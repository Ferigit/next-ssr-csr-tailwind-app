// types/auth.types.ts
export interface LoginCredentials {
    username: string;
    password: string;
}

export interface AuthToken {
    token: string;
    expiresAt?: number;
    isGuest: boolean;
}

export interface Session {
    deviceId: string;
    deviceName: string;
    lastActive: string;
    current?: boolean;
}

export interface AuthResponse {
    token: string;
    // other user data
}

export interface SessionsExceededError {
    code: 412;
    message: string;
}