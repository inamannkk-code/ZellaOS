# Setup Google Sign-In for ZellaOS

To operationalize the **Sign in with Google** button in ZellaOS, follow this guide to configure Google Cloud Developer Console credentials, environment variables, and API handlers.

---

## Step 1: Create OAuth 2.0 Credentials on Google Cloud
1. Go to the [Google Cloud Developer Console](https://console.cloud.google.com/).
2. Create a new project named **ZellaOS** or select your existing project.
3. In the left sidebar, navigate to **APIs & Services > OAuth consent screen**.
   - Choose **User Type**: **External** (or Internal if you only want to allow organization emails).
   - Fill in the required App information (App Name, Support email, Developer contact email).
   - Under **Scopes**, click Add/Remove Scopes and select `.../auth/userinfo.email` and `.../auth/userinfo.profile`.
   - Click Save and Continue.
4. Navigate to **APIs & Services > Credentials**.
5. Click **+ Create Credentials** at the top and select **OAuth client ID**.
6. Select **Application type**: **Web application**.
7. Set the client name (e.g., `ZellaOS Local Dev Client`).
8. Under **Authorized JavaScript origins**, click Add URI and enter:
   - `http://localhost:3000` (for development)
   - `https://your-production-domain.com` (for production)
9. Under **Authorized redirect URIs**, click Add URI and enter:
   - `http://localhost:3000/api/auth/callback/google` (dev callback URI)
   - `https://your-production-domain.com/api/auth/callback/google` (production callback URI)
10. Click **Create**. Copy the **Client ID** and **Client Secret** from the modal.

---

## Step 2: Configure Environment Variables
Open your `.env` (or `.env.local`) file in the root of ZellaOS and add the copied values:
```env
GOOGLE_CLIENT_ID="your-client-id-here.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-client-secret-here"
```

---

## Step 3: Implement OAuth 2.0 API Endpoints
Create these two API routes inside the Next.js App Router structure:

### 1. Redirect Initiator Route
Create `src/app/api/auth/google/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/auth/callback/google`;
  
  if (!clientId) {
    return NextResponse.json({ error: 'Google Client ID is not configured.' }, { status: 500 });
  }

  const url = `https://accounts.google.com/o/oauth2/v2/auth?` + 
    `client_id=${encodeURIComponent(clientId)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent('openid email profile')}` +
    `&access_type=offline` +
    `&prompt=consent`;

  return NextResponse.redirect(url);
}
```

### 2. Callback Exchanger Route
Create `src/app/api/auth/callback/google/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, createUser, createSession, createAuditLog } from '@/lib/db';
import { signToken } from '@/lib/jwt';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');
    
    if (!code) {
      return NextResponse.redirect(new URL('/?error=OAuth code missing', req.url));
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/auth/callback/google`;

    // 1. Exchange OAuth Authorization Code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId || '',
        client_secret: clientSecret || '',
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });
    
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      console.error('Google token exchange failed:', tokenData);
      return NextResponse.redirect(new URL('/?error=Token exchange failed', req.url));
    }

    // 2. Fetch User Profile info using the access token
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    
    const profile = await profileRes.json();
    if (!profile.email) {
      return NextResponse.redirect(new URL('/?error=Email not returned by Google', req.url));
    }

    const email = profile.email.toLowerCase();
    
    // 3. Check if user exists in database, or register them
    let user = await getUserByEmail(email);
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';

    if (!user) {
      // Create user automatically
      const userId = 'usr_' + Math.random().toString(36).substr(2, 9);
      user = {
        id: userId,
        email,
        username: profile.name ? profile.name.replace(/\s+/g, '').toLowerCase() : email.split('@')[0],
        firstName: profile.given_name || '',
        lastName: profile.family_name || '',
        phone: '',
        country: 'IN',
        passwordHash: 'OAUTH_GOOGLE', // Dummy password hash for Google OAuth users
        status: 'ACTIVE',
        role: 'USER',
        kyc: 'PENDING',
        signupDate: new Date().toISOString().split('T')[0],
        forcePasswordChange: false
      };
      
      await createUser(user);
      
      // Log Audit action
      await createAuditLog({
        id: 'audit_' + Math.random().toString(36).substr(2, 9),
        userId,
        admin: 'SYSTEM',
        action: 'USER_REGISTERED_OAUTH',
        target: `users/${userId}`,
        ip,
        location: 'IN',
        details: 'User registered via Google OAuth Sign-in.'
      });
    }

    // 4. Create Session cookie
    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    const sessionId = 'sess_' + Math.random().toString(36).substr(2, 9);
    
    await createSession({
      id: sessionId,
      userId: user.id,
      token,
      browser: req.headers.get('user-agent')?.substring(0, 100) || 'Unknown',
      device: 'Desktop/Mobile',
      ip,
      location: 'IN',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      rememberToken: null
    });

    const response = NextResponse.redirect(new URL('/dashboard', req.url));
    
    // Set secure cookie
    response.cookies.set('zellaos_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });

    return response;
  } catch (err: any) {
    console.error('Google Callback API Error:', err);
    return NextResponse.redirect(new URL('/?error=Internal server error during auth', req.url));
  }
}
```

---

## Step 4: Hook UI Button
Update the Google Sign-in button trigger inside `src/app/page.tsx` (Login form) to point to `/api/auth/google`:
```typescript
onClick={() => {
  window.location.href = '/api/auth/google';
}}
```
Once you perform these steps, users will be redirected to Google's consent screen, and upon authorization, will be authenticated and redirected directly into their ZellaOS workspace!
