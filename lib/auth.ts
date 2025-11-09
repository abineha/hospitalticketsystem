import {SignJWT, jwtVerify} from "jose";
import {cookies} from "next/headers";
import { logEvent } from "@/utils/sentry";
import { log } from "console";

const secret = new TextEncoder().encode(process.env.AUTH_SECRET);
const cookieName = "auth-token";

//encrypts and signs a JWT token with a 7 day expiration

export async function signAuthToken(payload: any) {
    try {
        const token = await new SignJWT(payload)
            .setProtectedHeader({alg: "HS256"})
            .setIssuedAt()
            .setExpirationTime("7d")
            .sign(secret);
        return token;
    } catch (error) {
        logEvent("Token signing failed", 'auth', {payload}, 'error', error);
        throw new Error("Token signing failed");
    }

}

//decrypts and verifies a JWT token from cookies
export async function verifyAuthToken<T>(token: string): Promise<T> {
    try {
        const {payload} = await jwtVerify(token, secret);
        return payload as T;
    
    } catch (error) {
        logEvent("Token decryption failed", 'auth', {tokenSnippet: token.slice(0,10)}, 'error', error);
        throw new Error("Token decryption failed");
    }

}

//set the auth cookie

export async function setAuthCookie(token: string) {
    try{
        const cookieStore = await cookies();
        cookieStore.set(cookieName, token, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: 7 * 24 * 60 * 60 // 7 days
        })
    } catch (error) {
            logEvent("Failed to set cookie", 'auth', {token}, 'error', error);
            throw new Error("Setting auth cookie failed");
    }   


}

//get auth token from cookies
export async function getAuthCookie(){
    const cookieStore = await cookies();
    const token = cookieStore.get(cookieName);
    return token?.value;

}

//remove auth cookie
export async function removeAuthCookie() {
    try{
        const cookieStore = await cookies();
        cookieStore.delete(cookieName);
    } catch (error) {
            logEvent("Failed to remove the auth cookie", 'auth', {}, 'error', error);
            throw new Error("Removing auth cookie failed");
    }  
}