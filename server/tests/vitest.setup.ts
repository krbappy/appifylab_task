process.env.NODE_ENV ||= 'test';
process.env.JWT_ACCESS_SECRET ||= 'a'.repeat(48);
process.env.JWT_REFRESH_SECRET ||= 'b'.repeat(48);
process.env.MONGODB_URI ||= 'mongodb://127.0.0.1:27017/placeholder';
process.env.COOKIE_SECURE ||= 'false';
process.env.COOKIE_SAMESITE ||= 'lax';
process.env.CORS_ORIGIN ||= 'http://localhost:5173';
