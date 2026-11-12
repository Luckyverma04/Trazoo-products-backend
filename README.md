<div align="center">

<img src="docs/banner.png" alt="Trazoo – Backend API" width="100%" />

# 🧩 Trazoo — Backend API

REST API for the Trazoo corporate gifting platform: **leads CRM**, **gift-kit products & pricing**, **proposal requests**, OTP sign-up and emails.

[🎨 Frontend repo](https://github.com/Luckyverma04/TrazooProductsFrontend)

![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white)

</div>

---

## ✨ Features

- **Leads CRM:** enquiries from the website, manual leads and **CSV bulk upload**; assign leads to associates (one by one or in bulk); status flow `PENDING → ACTIVE → CONFIRMED → COMPLETED / CANCELLED`; call / WhatsApp / email communication log per lead; dashboard summary
- **Gift kits:** products with Cloudinary images, active/inactive toggle, kit suggestions and **price calculator**, kit enquiries
- **Proposal requests** from the website, visible to admins
- **Auth:** register with **email OTP**, login with JWT, roles `admin` and `customer`; leads are assigned to team members (associates) who see them under "my leads"
- **Emails** via Brevo / Nodemailer
- Optional keep-alive ping so the free Render instance stays awake

## 🔌 API reference

🔒 = needs a JWT · 👑 = admin only

### Auth – `/api/auth`
| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Sign up (sends an OTP) |
| POST | `/verify-otp` · `/resend-otp` | Verify / resend email OTP |
| POST | `/login` | Login, returns a JWT |
| GET 🔒 | `/me` | Current user |
| GET 👑 | `/all` · `/:id` | Users |
| GET 👑 | `/dashboard/summary` | Admin summary |

### Leads – `/api/enquiry`
| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | New enquiry from the website |
| POST 🔒 | `/manual` | Add a lead manually |
| POST 🔒 | `/upload` | Bulk upload leads from a CSV file |
| GET 🔒 | `/` · `/:id` | All leads · one lead |
| GET 🔒 | `/my/leads` | Leads assigned to me |
| PUT 🔒 | `/:id/assign` · `/:id/status` | Assign to an associate · update status |
| POST 🔒 | `/assign/bulk` | Assign many leads at once |
| POST / GET 🔒 | `/:id/communication` | Add / list call, WhatsApp and email notes |
| GET 🔒 | `/dashboard/summary` | Lead stats |

### Gift kits – `/api`
| Method | Endpoint | Description |
|---|---|---|
| GET | `/products` · `/products/active` | Products |
| POST / PUT 👑 | `/products` · `/products/:id` | Create / update (with image) |
| PATCH 👑 | `/products/:id/toggle` | Activate / deactivate |
| GET | `/kit/suggestions` | Suggested kits |
| POST | `/kit/calculate-price` | Price for a custom kit |
| POST | `/kit-enquiry` | Send a kit enquiry |
| GET 👑 | `/kit-enquiry` · `/kit-enquiry/:id` | Kit enquiries |

### Proposals – `/api/proposal-requests`
| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Request a proposal |
| GET 👑 | `/` | All proposal requests |

## 🛠️ Tech stack

Node.js · Express · MongoDB / Mongoose · JWT · bcrypt · Multer + Cloudinary · csv-parser · Brevo / Nodemailer

## 🚀 Run locally

```bash
git clone https://github.com/Luckyverma04/Trazoo-products-backend.git
cd Trazoo-products-backend
npm install
# create .env (see below)
npm run dev            # or: npm start
```

### Environment variables

| Key | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for login tokens |
| `PORT` | Server port |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Product images |
| `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_USER`, `EMAIL_PASS` | Emails (OTP, notifications) |
| `ADMIN_EMAIL` | Admin notification address |
| `KEEP_ALIVE_URL` | Optional: URL to ping so the server doesn't sleep |

## 📁 Project structure

```
server.js              # app setup, CORS, routes, keep-alive
src/
├── config/            # MongoDB, Cloudinary
├── controllers/       # enquiry (leads), giftKit, kitEnquiry, proposalRequest, user
├── middleware/        # auth (JWT), admin check, uploads
├── models/            # Enquiry, Product, KitEnquiry, ProposalRequest, User
├── routes/
└── utils/sendEmail.js
```

---

## 🖼️ Image links

| Image | Link |
|---|---|
| Banner | https://raw.githubusercontent.com/Luckyverma04/Trazoo-products-backend/main/docs/banner.png |

<div align="center">

Built by **[Lucky Verma](https://github.com/Luckyverma04)**

</div>
