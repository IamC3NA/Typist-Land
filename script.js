// اسکرول نرم برای لینک‌ها - اصلاح شده برای جلوگیری از تداخل با لینک‌های معمولی
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const targetId = this.getAttribute('href');
        if (targetId && targetId.length > 1 && targetId.startsWith('#')) {
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        }
    });
});

// تابع showAlert
const showAlert = (message, type) => {
    const existingAlert = document.querySelector('.floating-alert');
    if (existingAlert) {
        existingAlert.remove();
    }

    const alertBox = document.createElement('div');
    alertBox.classList.add('floating-alert', type);
    alertBox.textContent = message;
    document.body.appendChild(alertBox);

    setTimeout(() => {
        alertBox.classList.add('show');
    }, 10);

    setTimeout(() => {
        alertBox.classList.remove('show');
        alertBox.addEventListener('transitionend', () => {
            alertBox.remove();
        }, { once: true });
    }, 5000);
};

// تابع اعتبارسنجی ایمیل
function isValidEmail(email) {
    const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return re.test(String(email).toLowerCase());
}

document.addEventListener('DOMContentLoaded', () => {
    // --- مدیریت دراپ زون و آپلود فایل ---
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('files');
    const fileList = document.getElementById('fileList');
    let filesToUpload = [];

    if (dropZone && fileInput && fileList) {
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, preventDefaults, false);
        });

        function preventDefaults(e) {
            e.preventDefault();
            e.stopPropagation();
        }

        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.add('highlight'), false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, () => dropZone.classList.remove('highlight'), false);
        });

        dropZone.addEventListener('drop', handleDrop, false);

        function handleDrop(e) {
            const dt = e.dataTransfer;
            const files = dt.files;
            handleFiles(files);
        }

        fileInput.addEventListener('change', (e) => {
            handleFiles(e.target.files);
        });

        function handleFiles(files) {
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                if (!filesToUpload.some(f => f.name === file.name && f.size === file.size)) {
                    filesToUpload.push(file);
                }
            }
            updateFileList();
        }

        function updateFileList() {
            fileList.innerHTML = '';
            if (filesToUpload.length === 0) {
                fileList.innerHTML = '<p style="text-align: center; color: var(--text-light);">فایلی انتخاب نشده است.</p>';
                return;
            }
            filesToUpload.forEach((file, index) => {
                const fileItem = document.createElement('div');
                fileItem.innerHTML = `
                    <span>${file.name} (${(file.size / 1024).toFixed(2)} KB)</span>
                    <i class="fas fa-times remove-file" data-index="${index}"></i>
                `;
                fileList.appendChild(fileItem);
            });

            fileList.querySelectorAll('.remove-file').forEach(button => {
                button.addEventListener('click', (e) => {
                    const indexToRemove = parseInt(e.target.dataset.index);
                    filesToUpload.splice(indexToRemove, 1);
                    updateFileList();
                });
            });
        }
        updateFileList();
    }

    // --- مدیریت فرم سفارش و توابع عمومی ---
    const orderForm = document.getElementById('orderForm');
    const contactForm = document.getElementById('contactForm');
    
    if (orderForm) {
        orderForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitButton = orderForm.querySelector('.submit-button');
            const originalText = submitButton.innerHTML;

            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> درحال ارسال...';
            submitButton.classList.add('loading');

            const formData = new FormData();
            formData.append('name', document.getElementById('name').value);
            const emailInput = document.getElementById('email').value;
            if (!isValidEmail(emailInput)) {
                showAlert('لطفاً یک ایمیل معتبر وارد کنید.', 'error');
                submitButton.innerHTML = originalText;
                submitButton.classList.remove('loading');
                return;
            }
            formData.append('email', emailInput);
            formData.append('phone', document.getElementById('phone').value);
            formData.append('service', document.getElementById('service').value);
            formData.append('pages', document.getElementById('pages').value);
            formData.append('description', document.getElementById('description').value);

            filesToUpload.forEach(file => {
                formData.append('files', file);
            });

            try {
                const response = await fetch('/submit-order', {
                    method: 'POST',
                    body: formData,
                });
                const result = await response.json();
                if (response.ok) {
                    showAlert(result.message, 'success');
                    orderForm.reset();
                    filesToUpload = [];
                    updateFileList();
                } else {
                    showAlert(result.message || 'خطا در ثبت سفارش.', 'error');
                }
            } catch (error) {
                console.error('Error submitting order:', error);
                showAlert('خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.', 'error');
            } finally {
                submitButton.innerHTML = originalText;
                submitButton.classList.remove('loading');
            }
        });
    }

    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitButton = contactForm.querySelector('.submit-button');
            const originalText = submitButton.innerHTML;
            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> درحال ارسال...';
            submitButton.classList.add('loading');
            const name = document.getElementById('contact-name').value;
            const email = document.getElementById('contact-email').value;
            const subject = document.getElementById('contact-subject').value;
            const message = document.getElementById('contact-message').value;

            try {
                const response = await fetch('/contact', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ name, email, subject, message }),
                });
                const result = await response.json();
                if (response.ok) {
                    showAlert(result.message, 'success');
                    contactForm.reset();
                } else {
                    showAlert(result.message || 'خطا در ارسال پیام. لطفاً دوباره تلاش کنید.', 'error');
                }
            } catch (error) {
                console.error('Error submitting contact form:', error);
                showAlert('خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.', 'error');
            } finally {
                submitButton.innerHTML = originalText;
                submitButton.classList.remove('loading');
            }
        });
    }

    // --- مدیریت تغییر تم (Dark/Light Mode) ---
    const themeToggleButton = document.querySelector('.theme-toggle-button');
    const applyTheme = (theme) => {
        document.body.classList.remove('dark-theme', 'light-theme');
        document.body.classList.add(theme);
        if (themeToggleButton) {
            if (theme === 'dark-theme') {
                themeToggleButton.classList.remove('fa-moon');
                themeToggleButton.classList.add('fa-sun');
            } else {
                themeToggleButton.classList.remove('fa-sun');
                themeToggleButton.classList.add('fa-moon');
            }
        }
    };

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        applyTheme(savedTheme);
    } else {
        applyTheme('light-theme');
    }

    if (themeToggleButton) {
        themeToggleButton.addEventListener('click', () => {
            let currentTheme = localStorage.getItem('theme');
            let newTheme = (currentTheme === 'dark-theme') ? 'light-theme' : 'dark-theme';
            localStorage.setItem('theme', newTheme);
            applyTheme(newTheme);
        });
    }

    const initialTheme = localStorage.getItem('theme') || 'light-theme';
    document.body.classList.add(initialTheme);
    if (themeToggleButton) {
        if (initialTheme === 'dark-theme') {
            themeToggleButton.classList.remove('fa-moon');
            themeToggleButton.classList.add('fa-sun');
        } else {
            themeToggleButton.classList.remove('fa-sun');
            themeToggleButton.classList.add('fa-moon');
        }
    }

    // --- مدیریت فرم ورود و ثبت‌نام در auth.html ---
    const loginSection = document.getElementById('login-section');
    const signupSection = document.getElementById('signup-section');
    const showLoginBtn = document.getElementById('show-login-btn');
    const showSignupBtn = document.getElementById('show-signup-btn');
    const authTagline = document.getElementById('auth-tagline');

    if (showLoginBtn && showSignupBtn) {
        showLoginBtn.addEventListener('click', () => {
            loginSection.style.display = 'block';
            signupSection.style.display = 'none';
            showLoginBtn.classList.add('active');
            showSignupBtn.classList.remove('active');
            authTagline.textContent = 'برای ورود، ایمیل خود را وارد کرده و کد تأیید را دریافت کنید.';
        });

        showSignupBtn.addEventListener('click', () => {
            loginSection.style.display = 'none';
            signupSection.style.display = 'block';
            showSignupBtn.classList.add('active');
            showLoginBtn.classList.remove('active');
            authTagline.textContent = 'برای ثبت‌نام، اطلاعات خود را تکمیل کرده و یک حساب کاربری بسازید.';
        });
    }
    
    const sendCodeBtn = document.getElementById('send-code-btn');
    const verifyBtn = document.getElementById('verify-btn');
    const loginEmailInput = document.getElementById('login-email');
    const verifyForm = document.getElementById('verify-form');

    sendCodeBtn?.addEventListener('click', async () => {
        const email = loginEmailInput.value.trim();
        if (!isValidEmail(email)) {
            showAlert('لطفاً ایمیل معتبر وارد کنید', 'error');
            return;
        }

        try {
            const res = await fetch('/send-verification-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const result = await res.json();
            showAlert(result.message, res.ok ? 'success' : 'error');
            if (res.ok) {
                if(verifyForm) verifyForm.style.display = 'block';
            }
        } catch (err) {
            showAlert('خطا در ارسال کد', 'error');
        }
    });

    verifyBtn?.addEventListener('click', async () => {
        const email = loginEmailInput.value.trim();
        const code = document.getElementById('verification-code').value.trim();

        try {
            const res = await fetch('/verify-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, code })
            });
            const result = await res.json();
            showAlert(result.message, res.ok ? 'success' : 'error');
            if (res.ok) {
                window.location.href = '/dashboard.html';
            }
        } catch (err) {
            showAlert('خطا در تأیید کد', 'error');
        }
    });

    const signupForm = document.getElementById('signup-form');
    signupForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value.trim();
        const confirmPassword = document.getElementById('signup-password-confirm').value.trim();

        if (!name || !email || !password || !confirmPassword) {
            showAlert('لطفاً تمام فیلدها را پر کنید.', 'error');
            return;
        }
        if (!isValidEmail(email)) {
            showAlert('لطفاً ایمیل معتبر وارد کنید.', 'error');
            return;
        }
        if (password.length < 6) {
            showAlert('رمز عبور باید حداقل ۶ کاراکتر باشد.', 'error');
            return;
        }
        if (password !== confirmPassword) {
            showAlert('رمز عبور و تکرار آن یکسان نیستند.', 'error');
            return;
        }

        try {
            const res = await fetch('/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            const result = await res.json();
            showAlert(result.message, res.ok ? 'success' : 'error');
            if (res.ok) {
                window.location.href = '/dashboard.html';
            }
        } catch (err) {
            showAlert('خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.', 'error');
        }
    });
    
    // ✅ نمایش یا مخفی کردن فرم اصلی بر اساس انتخاب "تلگرام یا واتساپ"
    const altCheckbox = document.getElementById('altMethod');
    const altInstructions = document.getElementById('altInstructions');
    
    if (altCheckbox && altInstructions && orderForm) {
        const allInputs = orderForm.querySelectorAll('.form-group:not(:first-child), .submit-button');
        altCheckbox.addEventListener('change', () => {
            if (altCheckbox.checked) {
                allInputs.forEach(el => el.style.display = 'none');
                altInstructions.style.display = 'block';
            } else {
                allInputs.forEach(el => el.style.display = '');
                altInstructions.style.display = 'none';
            }
        });
    }

    // Keyboard Animation Enhancement
    const keys = document.querySelectorAll('.key');
    const keyboard = document.querySelector('.keyboard');
    
    if (keyboard) {
        keyboard.addEventListener('mousemove', (e) => {
            const rect = keyboard.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            keyboard.style.transform = `perspective(1000px) rotateX(${(y - rect.height/2)/20}deg) rotateY(${(x - rect.width/2)/20}deg)`;
        });
        
        keyboard.addEventListener('mouseleave', () => {
            keyboard.style.transform = 'perspective(1000px) rotateX(0) rotateY(0)';
        });
        
        setInterval(() => {
            const randomKey = keys[Math.floor(Math.random() * keys.length)];
            if(randomKey) {
                randomKey.style.transform = 'translateY(5px)';
                setTimeout(() => {
                    randomKey.style.transform = 'translateY(0)';
                }, 100);
            }
        }, 300);
    }
});