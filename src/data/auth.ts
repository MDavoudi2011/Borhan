export const AUTH_COPY = {
  tabs: {
    login: "ورود",
    signup: "ثبت‌نام",
    ariaLabel: "انتخاب حالت ورود یا ثبت‌نام",
  },
  headings: {
    loginTitle: "ورود به برهان",
    signupTitle: "ساخت حساب در برهان",
  },
  showcase: {
    brand: "برهان",
  },
  google: {
    label: "ادامه با گوگل",
    loadingLabel: "در حال انتقال به گوگل...",
    divider: "یا",
  },
  fields: {
    emailLabel: "ایمیل",
    emailPlaceholder: "name@example.com",
    passwordLabel: "رمز عبور",
    passwordPlaceholderLogin: "رمز عبور خود را وارد کنید",
    passwordPlaceholderSignup: "حداقل ۸ کاراکتر",
    showPasswordAria: "نمایش رمز عبور",
    hidePasswordAria: "مخفی کردن رمز عبور",
    forgotPasswordLink: "رمز عبور را فراموش کرده‌اید؟",
  },
  actions: {
    loginSubmit: "ورود",
    loginLoading: "در حال ورود...",
    signupSubmit: "ثبت‌نام",
    signupLoading: "در حال ثبت‌نام...",
    enterOtpForUnconfirmed: "وارد کردن کد تأیید ایمیل",
  },
  validation: {
    emailRequired: "لطفاً نشانی ایمیل خود را وارد کنید.",
    emailInvalid: "نشانی ایمیل واردشده معتبر نیست.",
    passwordRequired: "لطفاً رمز عبور خود را وارد کنید.",
    passwordTooShort: "رمز عبور باید دست‌کم ۸ کاراکتر باشد.",
    otpIncomplete: "لطفاً کد ۶ رقمی را کامل وارد کنید.",
  },
  otp: {
    title: "تأیید ایمیل",
    subtitlePrefix: "کد ۶ رقمی ارسال‌شده به",
    inputGroupAria: "کد تأیید ۶ رقمی",
    verifySubmit: "تأیید و ورود",
    verifyLoading: "در حال بررسی...",
    resendButton: "ارسال مجدد کد",
    resendLoading: "در حال ارسال...",
    resendSuccess: "کد جدید ارسال شد.",
    editEmailButton: "ویرایش ایمیل",
    countdownPrefix: "ارسال مجدد تا",
    countdownSuffix: "ثانیه",
  },
  callbackError:
    "ورود انجام نشد یا پیوند تأیید منقضی شده است. لطفاً دوباره تلاش کنید.",
  alreadyRegisteredError:
    "حساب کاربری با این ایمیل از قبل ثبت شده است. از تب ورود استفاده کنید.",
  forgotPassword: {
    title: "بازیابی رمز عبور",
    subtitle:
      "نشانی ایمیل حساب خود را وارد کنید تا لینک تغییر رمز عبور برای شما ارسال شود.",
    submit: "ارسال لینک بازیابی",
    submitting: "در حال ارسال...",
    successTitle: "لینک بازیابی ارسال شد",
    successBody:
      "اگر حسابی با این ایمیل در برهان وجود داشته باشد، پیوند تغییر رمز عبور به صندوق ورودی شما ارسال شده است.",
    backToLogin: "بازگشت به صفحهٔ ورود",
  },
  resetPassword: {
    title: "تعیین رمز عبور جدید",
    subtitle: "رمز عبور جدید خود را با حداقل ۸ کاراکتر وارد کنید.",
    newPasswordLabel: "رمز عبور جدید",
    newPasswordPlaceholder: "حداقل ۸ کاراکتر",
    confirmLabel: "تکرار رمز عبور جدید",
    confirmPlaceholder: "رمز عبور جدید را دوباره وارد کنید",
    mismatchError: "رمز عبور جدید و تکرار آن یکسان نیستند.",
    submit: "ذخیرهٔ رمز جدید",
    submitting: "در حال ذخیره...",
    successMessage: "رمز عبور شما با موفقیت تغییر کرد. در حال انتقال...",
    invalidSessionMessage:
      "پیوند بازیابی رمز عبور نامعتبر یا منقضی شده است. لطفاً دوباره درخواست دهید.",
    requestNewLink: "درخواست لینک جدید",
  },
} as const;
