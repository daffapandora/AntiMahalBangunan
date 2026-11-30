# Deployment Checklist

## Pre-Deployment

- [ ] All environment variables configured in `.env`
- [ ] Database schema pushed (`npx prisma db push`)
- [ ] Prisma Client generated (`npx prisma generate`)
- [ ] Default admin user created (run seed script)
- [ ] Test login flow works
- [ ] Test checkout flow works
- [ ] Build succeeds locally (`npm run build`)
- [ ] Production server tested (`npm run serve:prod`)
- [ ] App is NOT running via `next dev` in production

## Environment Variables for Production

```env
# Database (Supabase/Neon)
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."

# Auth Secret (Generate new with: openssl rand -base64 32)
NEXTAUTH_SECRET="production-secret-here"
NEXTAUTH_URL="https://yourdomain.com"

# Optional
NODE_ENV="production"
```

## Vercel Deployment

1. Push code to GitHub
2. Import project on Vercel dashboard
3. Add environment variables in Vercel Settings
4. Deploy
5. Test production URL

## VPS Deployment (Docker)

1. Install Docker on VPS
2. Clone repository
3. Create `.env` file
4. Build and run:
   ```bash
   docker build -t buildingstorepos .
   docker run -d -p 3000:3000 --env-file .env buildingstorepos
   ```
5. Setup Nginx reverse proxy
6. Configure SSL with Let's Encrypt

## Post-Deployment Testing

- [ ] Can access login page
- [ ] Admin login works
- [ ] Cashier login works
- [ ] Product search works
- [ ] Checkout completes successfully
- [ ] Stock deducts correctly
- [ ] Invoice number generates
- [ ] Admin dashboard shows data
- [ ] Middleware blocks unauthorized access

## Performance Checks

- [ ] Page load < 2 seconds
- [ ] API response < 500ms
- [ ] No console errors
- [ ] Database queries optimized (check Prisma logs)

## Security Checklist

- [ ] HTTPS enabled
- [ ] HSTS and secure TLS ciphers configured at reverse proxy
- [ ] Environment variables secured
- [ ] No sensitive data in client code
- [ ] CORS configured
- [ ] Rate limiting enabled on login and sensitive endpoints
- [ ] SQL injection prevented (Prisma handles this)

## Monitoring Setup

- [ ] Error tracking (Sentry recommended)
- [ ] Performance monitoring
- [ ] Database backup schedule
- [ ] Uptime monitoring

## Backup Strategy

- [ ] Daily database backups (Supabase auto-backup)
- [ ] Code versioned in Git
- [ ] Environment variables documented
- [ ] Recovery procedure tested
