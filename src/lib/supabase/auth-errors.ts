export interface MappedAuthError {
  readonly message: string;
  readonly isUnconfirmedEmail: boolean;
}

export function mapSupabaseAuthError(
  rawMessage: string | undefined | null
): MappedAuthError {
  const normalized = (rawMessage ?? "").toLowerCase();

  if (normalized.includes("email not confirmed")) {
    return {
      message:
        "ایمیل شما هنوز تأیید نشده است. کد تأیید ارسال‌شده به ایمیل خود را وارد کنید.",
      isUnconfirmedEmail: true,
    };
  }

  if (
    normalized.includes("invalid login credentials") ||
    normalized.includes("invalid_credentials")
  ) {
    return {
      message: "ایمیل یا رمز عبور نادرست است.",
      isUnconfirmedEmail: false,
    };
  }

  if (
    normalized.includes("user already registered") ||
    normalized.includes("already been registered")
  ) {
    return {
      message:
        "حساب کاربری با این ایمیل از قبل وجود دارد. لطفاً از تب ورود اقدام کنید.",
      isUnconfirmedEmail: false,
    };
  }

  if (
    normalized.includes("token has expired") ||
    normalized.includes("otp_expired") ||
    normalized.includes("invalid otp") ||
    normalized.includes("token is invalid")
  ) {
    return {
      message:
        "کد تأیید نامعتبر یا منقضی شده است. لطفاً کد جدید درخواست کنید.",
      isUnconfirmedEmail: false,
    };
  }

  if (
    normalized.includes("rate limit") ||
    normalized.includes("too many requests") ||
    normalized.includes("for security purposes") ||
    normalized.includes("over_email_send_rate_limit")
  ) {
    return {
      message: "تعداد درخواست‌ها زیاد بوده است. لطفاً کمی بعد دوباره تلاش کنید.",
      isUnconfirmedEmail: false,
    };
  }

  if (normalized.includes("password should be at least")) {
    return {
      message: "رمز عبور باید دست‌کم ۸ کاراکتر باشد.",
      isUnconfirmedEmail: false,
    };
  }

  if (
    normalized.includes("unable to validate email") ||
    normalized.includes("invalid format") ||
    normalized.includes("invalid email")
  ) {
    return {
      message: "نشانی ایمیل واردشده معتبر نیست.",
      isUnconfirmedEmail: false,
    };
  }

  if (normalized.includes("provider is not enabled")) {
    return {
      message: "ورود با گوگل هنوز در تنظیمات احراز هویت فعال نشده است.",
      isUnconfirmedEmail: false,
    };
  }

  return {
    message: "خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.",
    isUnconfirmedEmail: false,
  };
}

