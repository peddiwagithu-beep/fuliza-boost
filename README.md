# FulizaBoost 🚀

**Boost Your Safaricom Fuliza Limit Instantly**

FulizaBoost is a modern, secure web application that allows Kenyan users to instantly increase their Safaricom Fuliza loan limits through simple M-Pesa payments.

## Features

✅ **Instant Limit Boost** - Increase your Fuliza limit immediately after payment
✅ **Secure M-Pesa Integration** - STK push for secure payments
✅ **7 Boost Packages** - From KSH 50 to KSH 7,500 fees (boost up to KSH 80K)
✅ **User-Friendly Interface** - Beautiful, responsive design
✅ **Transaction History** - Track all your boosts
✅ **Authentication** - Secure login/register system
✅ **Real-time Processing** - <1 minute processing time

## Technology Stack

**Frontend:**
- HTML5, CSS3, Vanilla JavaScript
- Responsive mobile-first design
- Progressive Web App ready

**Backend:**
- Node.js + Express
- M-Pesa STK Push API integration
- Local storage for demo (can be connected to any database)

**APIs:**
- Safaricom Daraja M-Pesa API

## Project Structure

```
fuliza-boost/
├── index.html                 # Main application
├── server.js                  # Backend API
├── package.json               # Dependencies
├── .env.example               # Environment variables template
├── public/                    # Static assets
│   ├── styles.css            # Global styles
│   └── app.js                # Main app logic
├── api/                       # API endpoints
│   ├── payment.js            # Payment processing
│   ├── auth.js               # Authentication
│   └── transactions.js       # Transaction history
└── README.md                 # This file
```

## Getting Started

### Prerequisites
- Node.js 14+
- npm or yarn
- Safaricom Daraja API credentials

### Installation

1. Clone the repository
```bash
git clone https://github.com/peddiwagithu-beep/fuliza-boost.git
cd fuliza-boost
```

2. Install dependencies
```bash
npm install
```

3. Configure environment variables
```bash
cp .env.example .env
# Edit .env with your Safaricom API credentials
```

4. Start the development server
```bash
npm run dev
```

5. Open http://localhost:3000 in your browser

## API Endpoints

### Payment Processing

**POST** `/payment/stk-push`
```json
{
  "phone": "254712345678",
  "amount": 50,
  "accountReference": "SAFARICOM FULIZA",
  "transactionDesc": "Fuliza Boost Payment"
}
```

### Authentication

**POST** `/auth/register`
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "254712345678",
  "password": "securepassword"
}
```

**POST** `/auth/login`
```json
{
  "phone": "254712345678",
  "password": "securepassword"
}
```

### Transactions

**GET** `/transactions/history`
- Returns user's transaction history

## Boost Packages

| Boost Amount | Service Fee | Value |
|---|---|---|
| KSH 1,000 | KSH 50 | Popular for first-timers |
| KSH 2,000 | KSH 100 | Good value |
| KSH 5,000 | KSH 250 | Most Popular ⭐ |
| KSH 10,000 | KSH 500 | Standard boost |
| KSH 20,000 | KSH 1,000 | Large boost |
| KSH 40,000 | KSH 3,000 | Very large boost |
| KSH 80,000 | KSH 7,500 | Best Value 🏆 |

## Security Features

- ✅ M-Pesa STK Push verification
- ✅ Password hashing (bcrypt)
- ✅ JWT token authentication
- ✅ HTTPS-only in production
- ✅ Rate limiting on payment endpoints
- ✅ Input validation & sanitization
- ✅ CORS protection

## Usage Workflow

1. **Landing Page** - User views features and testimonials
2. **Register/Login** - Create account or sign in
3. **Select Package** - Choose boost amount and enter M-Pesa number
4. **Payment Confirmation** - Review order details
5. **M-Pesa STK** - Receive STK push on phone, enter PIN
6. **Success** - Limit boosted immediately, view receipt
7. **History** - Track all transactions

## Environment Variables

```env
# Safaricom Daraja API
SAFARICOM_CONSUMER_KEY=your_consumer_key
SAFARICOM_CONSUMER_SECRET=your_consumer_secret
SAFARICOM_PASSKEY=your_passkey
SAFARICOM_BUSINESS_SHORTCODE=174379

# Server
PORT=3000
NODE_ENV=development
JWT_SECRET=your_jwt_secret

# Database (optional)
DATABASE_URL=mongodb://localhost:27017/fuliza-boost
```

## Development

```bash
# Run development server with auto-reload
npm run dev

# Run tests
npm test

# Build for production
npm run build

# Start production server
npm start
```

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Support

For issues, questions, or suggestions, please open a GitHub issue or contact support@fulizaboost.app

## Disclaimer

⚠️ FulizaBoost is not affiliated with Safaricom Limited or M-Pesa. This is a third-party service for demonstration purposes. Users should verify all transactions independently.

---

**Made with ❤️ by FulizaBoost Team**
