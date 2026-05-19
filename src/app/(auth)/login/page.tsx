"use client"

import { signIn } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { useState } from "react"
import { Loader2, Mail, ShieldAlert } from "lucide-react"

export default function LoginPage() {
    const [isLoading, setIsLoading] = useState(false)

    const handleGoogleLogin = async () => {
        setIsLoading(true)
        try {
            await signIn("google", { callbackUrl: "/inbox" })
        } catch (error) {
            console.error("Login error:", error)
            setIsLoading(false)
        }
    }

    return (
        <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-slate-950 text-white font-sans">
            {/* Ambient Background Glows */}
            <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />

            <div className="w-full max-w-md p-8 mx-4 z-10">
                <div className="flex flex-col items-center mb-10 text-center">
                    {/* Brand Logo */}
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-4 animate-pulse">
                        <Mail className="w-8 h-8 text-white" />
                    </div>
                    
                    <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                        Welcome to MailHub
                    </h1>
                    <p className="text-slate-400 mt-2 text-sm max-w-xs">
                        A premium catch-all email client using your custom Cloudflare domain & a single Gmail inbox.
                    </p>
                </div>

                {/* Login Card */}
                <div className="bg-slate-900/60 border border-slate-800/80 backdrop-blur-xl rounded-2xl p-6 shadow-2xl space-y-6">
                    <div className="space-y-2 text-center">
                        <h2 className="text-lg font-medium text-slate-200">Authenticate</h2>
                        <p className="text-xs text-slate-500">
                            Access all configured email aliases via your central Google Account.
                        </p>
                    </div>

                    <Button 
                        onClick={handleGoogleLogin} 
                        disabled={isLoading}
                        className="w-full h-12 bg-white text-slate-900 hover:bg-slate-100 font-semibold rounded-xl flex items-center justify-center gap-3 transition-all duration-300 transform active:scale-95 shadow-md shadow-white/5 disabled:opacity-50"
                    >
                        {isLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin text-slate-900" />
                        ) : (
                            <>
                                {/* Simple Google G SVG */}
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
                                    <path
                                        fill="#EA4335"
                                        d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.47 14.97 1 12 1 7.35 1 3.4 3.65 1.5 7.5l3.87 3C6.28 7.42 8.9 5.04 12 5.04z"
                                    />
                                    <path
                                        fill="#4285F4"
                                        d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.43c-.28 1.44-1.09 2.67-2.3 3.48l3.6 2.79c2.1-1.94 3.76-4.79 3.76-8.42z"
                                    />
                                    <path
                                        fill="#FBBC05"
                                        d="M5.37 14.5c-.24-.72-.37-1.49-.37-2.3c0-.81.13-1.58.37-2.3l-3.87-3C.68 8.44 0 10.15 0 12s.68 3.56 1.5 5.1l3.87-3z"
                                    />
                                    <path
                                        fill="#34A853"
                                        d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.6-2.79c-1.1.74-2.51 1.18-4.36 1.18-3.1 0-5.72-2.38-6.63-5.46l-3.87 3C3.4 20.35 7.35 23 12 23z"
                                    />
                                </svg>
                                <span>Sign in with Google</span>
                            </>
                        )}
                    </Button>

                    <div className="border-t border-slate-800/80 pt-4 flex gap-2 items-start text-xs text-slate-500">
                        <ShieldAlert className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                        <span>
                            Make sure to authorize the requested Gmail scopes so MailHub can retrieve and send emails.
                        </span>
                    </div>
                </div>
            </div>
        </div>
    )
}
