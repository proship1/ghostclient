# Facebook Messenger Automation SaaS

ระบบส่งข้อความติดตามลูกค้า Facebook Messenger อัตโนมัติ ที่ช่วยธุรกิจในการติดตามลูกค้าที่ไม่ตอบกลับข้อความ

## คุณสมบัติหลัก

- 🤖 ระบบส่งข้อความติดตามอัตโนมัติ
- 📱 Real-time updates ผ่าน WebSocket
- 💬 จัดการหลาย Facebook Page พร้อมกัน
- ⚙️ ปรับแต่งลำดับข้อความติดตาม
- 🚫 ระบบบล็อกลูกค้าที่ไม่ตอบกลับ
- 📊 แดชบอร์ดติดตามสถิติ
- 🎛️ ควบคุมหยุด/เปิดระบบอัตโนมัติ

## เทคโนโลยี

### Backend
- Node.js + Express
- PostgreSQL database
- Redis for job queue
- Bull Queue for message scheduling
- Socket.io for real-time updates
- Sequelize ORM
- JWT authentication

### Frontend
- React 18
- Tailwind CSS
- React Router v6
- Socket.io client
- Axios for API calls

### Deployment
- Fly.io hosting
- Docker containerization
- PostgreSQL addon
- Redis addon

## การติดตั้งและใช้งาน

### 1. Clone repository
```bash
git clone <repository-url>
cd fb-messenger-automation
```

### 2. ติดตั้ง dependencies
```bash
# Install server dependencies
npm install

# Install client dependencies
cd client && npm install
```

### 3. ตั้งค่า Environment Variables
สร้างไฟล์ `.env` จาก `.env.example`:

```env
# Database
DATABASE_URL=postgres://user:password@localhost:5432/fb_messenger_automation
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-jwt-key

# Facebook
FACEBOOK_APP_ID=your-facebook-app-id
FACEBOOK_APP_SECRET=your-facebook-app-secret
FACEBOOK_VERIFY_TOKEN=your-webhook-verify-token

# URLs
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
```

### 4. ตั้งค่าฐานข้อมูล
```bash
# Run database migrations
npm run migrate
```

### 5. เริ่มต้นใช้งาน
```bash
# Development mode (run both client and server)
npm run dev

# Production mode
npm run build
npm start
```

## การตั้งค่า Facebook App

1. ไปที่ [Facebook Developers](https://developers.facebook.com)
2. สร้าง Facebook App ใหม่
3. เพิ่ม Messenger Platform
4. ตั้งค่า Webhook:
   - URL: `https://your-domain.fly.dev/webhooks/facebook`
   - Verify Token: ตั้งค่าใน environment variable
   - Subscribe: messages, messaging_postbacks
5. ให้สิทธิ์การใช้งาน pages_messaging, pages_show_list, pages_manage_metadata

## การ Deploy บน Fly.io

### 1. ติดตั้ง Fly CLI
```bash
curl -L https://fly.io/install.sh | sh
```

### 2. Login และสร้าง app
```bash
fly auth login
fly apps create fb-messenger-automation
```

### 3. สร้าง PostgreSQL database
```bash
fly postgres create --name fb-messenger-automation-db
fly postgres attach --app fb-messenger-automation fb-messenger-automation-db
```

### 4. สร้าง Redis instance
```bash
fly redis create --name fb-messenger-automation-redis
fly redis attach --app fb-messenger-automation fb-messenger-automation-redis
```

### 5. ตั้งค่า Environment Variables
```bash
fly secrets set JWT_SECRET="your-jwt-secret"
fly secrets set FACEBOOK_APP_ID="your-app-id"
fly secrets set FACEBOOK_APP_SECRET="your-app-secret"
fly secrets set FACEBOOK_VERIFY_TOKEN="your-verify-token"
```

### 6. Deploy
```bash
fly deploy
```

### 7. Run database migrations
```bash
fly ssh console
npm run migrate
```

## โครงสร้างโปรเจค

```
├── server/                 # Backend Node.js application
│   ├── config/            # Configuration files
│   ├── controllers/       # Route controllers
│   ├── middleware/        # Express middleware
│   ├── models/           # Sequelize models
│   ├── routes/           # Express routes
│   ├── services/         # Business logic services
│   ├── jobs/             # Queue job processors
│   └── utils/            # Utility functions
├── client/                # React frontend
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API and socket services
│   │   ├── contexts/     # React contexts
│   │   └── utils/        # Frontend utilities
│   └── public/
├── database/              # Database migrations and seeders
│   ├── migrations/
│   └── seeders/
├── logs/                  # Application logs
├── Dockerfile            # Docker configuration
├── fly.toml              # Fly.io configuration
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - ลงทะเบียนผู้ใช้
- `POST /api/auth/login` - เข้าสู่ระบบ
- `GET /api/auth/profile` - ดูข้อมูลโปรไฟล์
- `PUT /api/auth/profile` - อัพเดทโปรไฟล์

### Facebook Integration
- `GET /api/facebook/auth-url` - ดึง Facebook OAuth URL
- `POST /api/facebook/connect` - เชื่อมต่อ Facebook Page
- `GET /api/facebook/pages` - ดูรายการ Facebook Pages
- `DELETE /api/facebook/pages/:id` - ตัดการเชื่อมต่อ Page

### Dashboard
- `GET /api/dashboard` - ดูข้อมูล Dashboard
- `GET /api/dashboard/conversations` - ดูรายการการสนทนา
- `GET /api/dashboard/conversations/:id` - ดูรายละเอียดการสนทนา

### Message Sequences
- `GET /api/sequences` - ดูรายการลำดับข้อความ
- `POST /api/sequences` - สร้างลำดับข้อความ
- `PUT /api/sequences/:id` - แก้ไขลำดับข้อความ
- `DELETE /api/sequences/:id` - ลบลำดับข้อความ

### Automation
- `POST /api/automation/toggle` - หยุด/เปิดระบบอัตโนมัติ
- `GET /api/automation/status` - ดูสถานะระบบอัตโนมัติ

### Webhooks
- `GET /webhooks/facebook` - Facebook webhook verification
- `POST /webhooks/facebook` - Facebook webhook handler

## การทำงานของระบบ

1. **ลูกค้าส่งข้อความเข้ามา** → บันทึกในฐานข้อมูล
2. **เจ้าของเพจตอบกลับ** → เริ่มจับเวลาการตอบกลับของลูกค้า
3. **ลูกค้าไม่ตอบกลับตามเวลาที่กำหนด** → เริ่มระบบส่งข้อความติดตาม
4. **ส่งข้อความติดตามตามลำดับ** → ส่งข้อความที่กำหนดไว้ตามช่วงเวลา
5. **หากลูกค้าตอบกลับ** → หยุดระบบอัตโนมัติทันที
6. **หากลูกค้าไม่ตอบกลับครบทุกข้อความ** → บล็อกลูกค้าและส่งข้อความแจ้งเตือน

## การใช้งาน

1. **ลงทะเบียน/เข้าสู่ระบบ**
2. **เชื่อมต่อ Facebook Page** ในหน้าตั้งค่า
3. **สร้างลำดับข้อความติดตาม** ในหน้าลำดับข้อความ
4. **ติดตามการสนทนา** ในแดชบอร์ดและหน้าการสนทนา
5. **ควบคุมระบบ** ด้วยปุ่มหยุด/เปิดในหน้าหลัก

## การพัฒนาต่อ

- เพิ่มการส่งรูปภาพและไฟล์
- รองรับ Facebook Messenger templates
- ระบบ Analytics แบบละเอียด
- การจัดกลุ่มลูกค้า
- ระบบ CRM พื้นฐาน
- Multi-language support

## การสนับสนุน

หากพบปัญหาหรือต้องการความช่วยเหลือ กรุณาติดต่อทีมพัฒนา

## License

MIT License - ใช้งานเพื่อการค้าได้