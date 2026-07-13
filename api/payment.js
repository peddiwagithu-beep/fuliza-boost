const axios = require('axios');
const { validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

// Rate limiting for payment endpoints
const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: 'Too many payment requests, please try again later'
});

// Mock data storage (replace with DB in production)
const payments = new Map();

// ══════════════════════════════════════════
// GET SAFARICOM ACCESS TOKEN
// ══════════════════════════════════════════
async function getSafaricomToken() {
  try {
    const auth = Buffer.from(
      `${process.env.SAFARICOM_CONSUMER_KEY}:${process.env.SAFARICOM_CONSUMER_SECRET}`
    ).toString('base64');

    const response = await axios.get(
      'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      {
        headers: { Authorization: `Basic ${auth}` }
      }
    );

    return response.data.access_token;
  } catch (error) {
    console.error('Token generation error:', error.message);
    throw new Error('Failed to get Safaricom token');
  }
}

// ══════════════════════════════════════════
// STK PUSH
// ══════════════════════════════════════════
exports.stkPush = [paymentLimiter, async (req, res) => {
  try {
    const { phone, amount, accountReference, transactionDesc } = req.body;

    // Validation
    if (!phone || !amount) {
      return res.status(400).json({ error: 'Phone and amount are required' });
    }

    if (amount < 50 || amount > 7500) {
      return res.status(400).json({ error: 'Amount must be between 50 and 7500' });
    }

    // Normalize phone number
    let normalizedPhone = phone.toString();
    if (normalizedPhone.startsWith('0')) {
      normalizedPhone = '254' + normalizedPhone.slice(1);
    }
    if (!normalizedPhone.startsWith('254')) {
      normalizedPhone = '254' + normalizedPhone;
    }

    console.log(`\n📱 STK Push Request`);
    console.log(`Phone: ${normalizedPhone}`);
    console.log(`Amount: KSH ${amount}`);

    // Get Safaricom token
    const token = await getSafaricomToken();

    // Prepare STK push payload
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    const password = Buffer.from(
      `${process.env.SAFARICOM_BUSINESS_SHORTCODE}${process.env.SAFARICOM_PASSKEY}${timestamp}`
    ).toString('base64');

    const stkPayload = {
      BusinessShortCode: process.env.SAFARICOM_BUSINESS_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: normalizedPhone,
      PartyB: process.env.SAFARICOM_BUSINESS_SHORTCODE,
      PhoneNumber: normalizedPhone,
      CallBackURL: process.env.SAFARICOM_CALLBACK_URL || 'https://yourdomain.com/callback',
      AccountReference: accountReference || 'FULIZA',
      TransactionDesc: transactionDesc || 'Fuliza Boost Payment'
    };

    console.log('Sending to Safaricom...');

    // Send to Safaricom
    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      stkPayload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('✅ STK Push sent successfully');
    console.log('Response:', response.data);

    // Store payment record
    const paymentRef = response.data.CheckoutRequestID || `REF-${Date.now()}`;
    payments.set(paymentRef, {
      id: paymentRef,
      phone: normalizedPhone,
      amount: amount,
      status: 'pending',
      createdAt: new Date(),
      resultCode: null,
      resultDesc: null
    });

    res.json({
      success: true,
      message: 'STK push sent successfully',
      checkoutRequestId: response.data.CheckoutRequestID,
      responseCode: response.data.ResponseCode,
      responseDescription: response.data.ResponseDescription,
      merchantRequestId: response.data.MerchantRequestID
    });
  } catch (error) {
    console.error('STK Push Error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to initiate STK push'
    });
  }
}];

// ══════════════════════════════════════════
// PAYMENT CALLBACK
// ══════════════════════════════════════════
exports.handleCallback = (req, res) => {
  try {
    console.log('\n📥 Callback received:');
    console.log(JSON.stringify(req.body, null, 2));

    const { Body } = req.body;
    if (!Body) {
      return res.status(400).json({ ResultCode: 1, ResultDesc: 'Invalid callback format' });
    }

    const stkCallback = Body.stkCallback;
    const checkoutRequestId = stkCallback.CheckoutRequestID;
    const resultCode = stkCallback.ResultCode;
    const resultDesc = stkCallback.ResultDesc;

    // Update payment status
    if (payments.has(checkoutRequestId)) {
      const payment = payments.get(checkoutRequestId);
      payment.status = resultCode === 0 ? 'completed' : 'failed';
      payment.resultCode = resultCode;
      payment.resultDesc = resultDesc;
      console.log(`✅ Payment ${checkoutRequestId}: ${payment.status}`);
    }

    // Always return success to Safaricom
    res.json({
      ResultCode: 0,
      ResultDesc: 'Callback received successfully'
    });
  } catch (error) {
    console.error('Callback Error:', error);
    res.json({
      ResultCode: 1,
      ResultDesc: 'Error processing callback'
    });
  }
};

// ══════════════════════════════════════════
// GET PAYMENT STATUS
// ══════════════════════════════════════════
exports.getPaymentStatus = (req, res) => {
  try {
    const { refNo } = req.params;
    const payment = payments.get(refNo);

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    res.json({
      success: true,
      payment: {
        id: payment.id,
        phone: payment.phone,
        amount: payment.amount,
        status: payment.status,
        resultCode: payment.resultCode,
        resultDesc: payment.resultDesc,
        createdAt: payment.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
