const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const cors = require('cors');
const multer = require('multer'); // برای مدیریت آپلود فایل‌ها

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // برای امکان ارتباط بین فرانت‌اند و بک‌اند در دامنه‌های مختلف
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// **نکته مهم:** مطمئن شوید که فایل‌های فرانت‌اند شما (index.html, script.js, style.css, contact.html)
// داخل پوشه‌ای به نام 'public' در کنار فایل server.js قرار دارند.
app.use(express.static('public'));

// پیکربندی Nodemailer برای ارسال ایمیل
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'typistland@gmail.com', // **ایمیل شما**
        pass: 'oezf svbm jfin suoo'   // **رمز عبور برنامه (App Password) برای جیمیل**
    }
});

// پیکربندی Multer برای آپلود فایل
const storage = multer.memoryStorage(); // ذخیره فایل‌ها در حافظه
const upload = multer({ storage: storage });

// مسیر برای ثبت سفارش
app.post('/submit-order', upload.array('files', 10), async (req, res) => {
    const { name, email, phone, service, pages, description } = req.body;
    const files = req.files; // فایل‌های آپلود شده توسط multer
    
    // ✅ اعتبارسنجی ایمیل
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'ایمیل وارد شده معتبر نیست.' });
    }

    // اطمینان حاصل کنید که فیلدهای اجباری پر شده‌اند
    if (!name || !email || !service || !description) {
        return res.status(400).json({ message: 'لطفاً تمام فیلدهای اجباری را پر کنید.' });
    }

    // آماده‌سازی پیوست‌ها برای ایمیل
    const attachments = files.map(file => ({
        filename: file.originalname,
        content: file.buffer, // محتوای باینری فایل
        contentType: file.mimetype
    }));

    const mailOptions = {
        from: email, // ایمیل فرستنده (که از فرم گرفته شده)
        to: 'typistland@gmail.com', // ایمیل دریافت کننده (ایمیل خودتان)
        subject: `سفارش جدید تایپ از ${name} - ${service}`,
        text: `
            سفارش جدیدی از طریق سایت Typist Land دریافت شد:

            نام: ${name}
            ایمیل: ${email}
            شماره تماس: ${phone || 'وارد نشده'}
            نوع خدمت: ${service}
            تعداد تقریبی صفحات/دقایق: ${pages || 'وارد نشده'}
            توضیحات:
            ${description}
        `,
        html: `
            <div style="direction: rtl; font-family: 'Vazirmatn', sans-serif; line-height: 1.6; color: #333;">
                <h2 style="color: #007bff;">سفارش جدید تایپ</h2>
                <p>یک سفارش جدید از طریق فرم سایت شما دریافت شد:</p>
                <ul style="list-style-type: none; padding: 0;">
                    <li><strong>نام:</strong> ${name}</li>
                    <li><strong>ایمیل:</strong> ${email}</li>
                    <li><strong>شماره تماس:</strong> ${phone || 'وارد نشده'}</li>
                    <li><strong>نوع خدمت:</strong> ${service}</li>
                    <li><strong>تعداد تقریبی صفحات/دقایق:</strong> ${pages || 'وارد نشده'}</li>
                </ul>
                <h3>توضیحات پروژه:</h3>
                <p style="background-color: #f0f0f0; padding: 15px; border-radius: 8px; border: 1px solid #ddd;">
                    ${description.replace(/\n/g, '<br>')}
                </p>
                ${attachments.length > 0 ? `<p><strong>تعداد فایل‌های پیوست شده:</strong> ${attachments.length}</p>` : '<p>فایلی پیوست نشده است.</p>'}
                <p style="font-size: 0.9em; color: #777;">این ایمیل به صورت خودکار از سایت Typist Land ارسال شده است.</p>
            </div>
        `,
        attachments: attachments.length > 0 ? attachments : [] // اضافه کردن پیوست‌ها فقط اگر وجود دارند
    };

    try {
        await transporter.sendMail(mailOptions);
        res.status(200).json({ message: 'سفارش شما با موفقیت ثبت و ارسال شد. به زودی با شما تماس خواهیم گرفت.' });
    } catch (error) {
        console.error('Error submitting order form:', error);
        // ارسال خطای دقیق‌تر به فرانت‌اند برای اشکال‌زدایی
        let errorMessage = 'خطا در ثبت سفارش. لطفاً مطمئن شوید تنظیمات ایمیل (App Password) صحیح است.';
        if (error.code === 'EAUTH') {
            errorMessage = 'خطا در احراز هویت ایمیل (App Password). لطفاً رمز عبور برنامه جیمیل خود را بررسی کنید.';
        } else if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') {
            errorMessage = 'خطا در اتصال به سرور ایمیل. لطفاً اتصال اینترنت خود را بررسی کنید.';
        }
        res.status(500).json({ message: errorMessage });
    }
});

// مسیر برای فرم تماس با ما
app.post('/contact', async (req, res) => {
    const { name, email, subject, message } = req.body;

    // اعتبار سنجی اولیه
    if (!name || !email || !subject || !message) {
        return res.status(400).json({ message: 'لطفاً تمام فیلدهای فرم را پر کنید.' });
    }

    const mailOptions = {
        from: email, // ایمیل فرستنده
        to: 'typistland@gmail.com', // ایمیل خودتان
        subject: `پیام جدید: ${subject} (از ${name})`,
        text: `
            پیام جدیدی از طریق فرم تماس با ما دریافت شد:

            نام: ${name}
            ایمیل: ${email}
            موضوع: ${subject}
            پیام:
            ${message}
        `,
        html: `
            <div style="direction: rtl; font-family: 'Vazirmatn', sans-serif; line-height: 1.6; color: #333;">
                <h2 style="color: #007bff;">پیام جدید از فرم تماس</h2>
                <p>یک پیام جدید از طریق فرم تماس در سایت شما دریافت شد:</p>
                <ul style="list-style-type: none; padding: 0;">
                    <li><strong>نام:</strong> ${name}</li>
                    <li><strong>ایمیل:</strong> ${email}</li>
                    <li><strong>موضوع:</strong> ${subject}</li>
                </ul>
                <h3>متن پیام:</h3>
                <p style="background-color: #f0f0f0; padding: 15px; border-radius: 8px; border: 1px solid #ddd;">
                    ${message.replace(/\n/g, '<br>')}
                </p>
                <p style="font-size: 0.9em; color: #777;">این ایمیل به صورت خودکار از سایت Typist Land ارسال شده است.</p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        res.status(200).json({ message: 'پیام شما با موفقیت ارسال شد.' });
    } catch (error) {
        console.error('Error sending contact email:', error);
        // ارسال خطای دقیق‌تر به فرانت‌اند برای اشکال‌زدایی
        let errorMessage = 'خطا در ارسال پیام. لطفاً مطمئن شوید تنظیمات ایمیل (App Password) صحیح است.';
        if (error.code === 'EAUTH') {
            errorMessage = 'خطا در احراز هویت ایمیل (App Password). لطفاً رمز عبور برنامه جیمیل خود را بررسی کنید.';
        } else if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') {
            errorMessage = 'خطا در اتصال به سرور ایمیل. لطفاً اتصال اینترنت خود را بررسی کنید.';
        }
        res.status(500).json({ message: errorMessage });
    }
});

// مدیریت خطاهای عمومی (Unhandled errors)
app.use((err, req, res, next) => {
    console.error('Unhandled server error:', err);
    if (res.headersSent) {
        return next(err);
    }
    res.status(500).json({ message: 'خطای داخلی سرور رخ داده است. لطفاً بعداً دوباره تلاش کنید.' });
});

const codes = {}; // حافظه موقت برای ذخیره کدهای ارسال‌شده

function generateCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// ارسال کد به ایمیل
app.post('/send-verification-code', async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'ایمیل لازم است.' });

    const code = generateCode();
    codes[email] = code; // ذخیره کد

    try {
        await transporter.sendMail({
            from: 'typistland@gmail.com',
            to: email,
            subject: 'کد ورود تایپیست لند',
            text: `کد ورود شما: ${code}`
        });

        res.status(200).json({ message: 'کد با موفقیت ارسال شد.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'ارسال ایمیل با خطا مواجه شد.' });
    }
});

// بررسی کد تأیید
app.post('/verify-code', (req, res) => {
    const { email, code } = req.body;

    if (codes[email] && codes[email] === code) {
        delete codes[email]; // حذف بعد از استفاده
        res.status(200).json({ message: 'کد تأیید شد. خوش آمدید!' });
    } else {
        res.status(400).json({ message: 'کد اشتباه است یا منقضی شده است.' });
    }
});

// مسیر جدید برای ثبت‌نام کاربر
app.post('/register', async (req, res) => {
    const { name, lastname, email, phone, password, confirmPassword } = req.body;

    // اعتبارسنجی اولیه
    if (!name || !lastname || !email || !password || !confirmPassword) {
        return res.status(400).json({ message: 'لطفاً تمام فیلدهای اجباری را پر کنید.' });
    }

    // بررسی مطابقت رمز عبور و تکرار آن
    if (password !== confirmPassword) {
        return res.status(400).json({ message: 'رمز عبور و تکرار آن مطابقت ندارند.' });
    }

    // بررسی فرمت ایمیل
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'ایمیل وارد شده معتبر نیست.' });
    }

    // در اینجا می‌توانید اطلاعات را در دیتابیس ذخیره کنید
    // فعلاً فقط یک پاسخ موفقیت‌آمیز برمی‌گردانیم

    try {
        // ارسال ایمیل خوش‌آمدگویی
        await transporter.sendMail({
            from: 'typistland@gmail.com',
            to: email,
            subject: 'خوش آمدید به تایپیست لند',
            html: `
                <div style="direction: rtl; font-family: 'Vazirmatn', sans-serif; line-height: 1.6; color: #333;">
                    <h2 style="color: #007bff;">ثبت‌نام موفقیت‌آمیز</h2>
                    <p>عزیز ${name} ${lastname}،</p>
                    <p>ثبت‌نام شما در سایت تایپیست لند با موفقیت انجام شد.</p>
                    <p>از این پس می‌توانید از خدمات ما استفاده کنید.</p>
                    <p style="font-size: 0.9em; color: #777;">این ایمیل به صورت خودکار از سایت Typist Land ارسال شده است.</p>
                </div>
            `
        });

        res.status(200).json({ message: 'ثبت‌نام با موفقیت انجام شد. به زودی به صفحه اصلی هدایت می‌شوید.' });
    } catch (error) {
        console.error('Error in registration:', error);
        res.status(500).json({ message: 'خطا در ثبت‌نام. لطفاً بعداً دوباره تلاش کنید.' });
    }
});

app.listen(3000, '0.0.0.0', () => {
    console.log('Server running on http://192.168.0.4:3000');
});