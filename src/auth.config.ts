import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
    pages: {
        signIn: '/login',
    },
    session: {
        strategy: 'jwt',
    },
    callbacks: {
        async jwt({ token, account }) {
            if (account) {
                token.accessToken = account.access_token;
                token.refreshToken = account.refresh_token;
            }
            return token;
        },
        async session({ session, token }) {
            if (token) {
                (session as any).accessToken = token.accessToken;
                (session as any).refreshToken = token.refreshToken;
            }
            return session;
        },
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = !!auth?.user;
            const isOnInbox = nextUrl.pathname.startsWith('/inbox');
            const isOnAuthPage = nextUrl.pathname === '/login';

            if (isOnInbox) {
                if (isLoggedIn) return true;
                return false; // Redirect unauthenticated users to login page
            }

            if (isOnAuthPage && isLoggedIn) {
                const defaultInbox = process.env.MANAGED_INBOXES?.split(',')[0] || 'sales';
                return Response.redirect(new URL(`/inbox/${defaultInbox}`, nextUrl));
            }

            return true;
        },
    },
    providers: [],
} satisfies NextAuthConfig;
