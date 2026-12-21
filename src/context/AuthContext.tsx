import {
    User,
    createUserWithEmailAndPassword,
    deleteUser,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut,
} from "firebase/auth";
import { get, ref, set } from "firebase/database";
import {
    ReactNode,
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";
import { auth, rtdb } from "../lib/firebase";

export type Role = "mahasiswa" | "dpl" | "admin";

export type Profile = {
    nama: string;
    email: string;
    role: Role;
    unitId: string | null;
};

type AuthContextType = {
    user: User | null;
    profile: Profile | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (
        nama: string,
        email: string,
        password: string,
        kodeUnit: string
    ) => Promise<void>;
    logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (u) => {
            setUser(u);
            if (u) {
                try {
                    const snap = await get(ref(rtdb, `users/${u.uid}`));
                    setProfile(snap.exists() ? (snap.val() as Profile) : null);
                } catch {
                    setProfile(null);
                }
            } else {
                setProfile(null);
            }
            setLoading(false);
        });
        return unsub;
    }, []);

    const login = async (email: string, password: string) => {
        await signInWithEmailAndPassword(auth, email.trim(), password);
    };

    const register = async (
        nama: string,
        email: string,
        password: string,
        kodeUnit: string
    ) => {
        const cred = await createUserWithEmailAndPassword(
            auth,
            email.trim(),
            password
        );

        try {
            const kode = kodeUnit
                .trim()
                .toUpperCase()
                .replace(/[.#$\[\]\/]/g, "");
            const snap = kode ? await get(ref(rtdb, `kodeUnit/${kode}`)) : null;

            console.log("KODE YANG DICARI:", kode);
            console.log("DATABASE URL:", process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL);
            console.log("DATA KODE UNIT:", snap?.val());
            console.log("KODE DITEMUKAN:", snap?.exists());

            if (!snap || !snap.exists()) {
                throw new Error("KODE_UNIT_TIDAK_VALID");
            }

            const data: Profile = {
                nama: nama.trim(),
                email: email.trim(),
                role: "mahasiswa",
                unitId: snap.val() as string,
            };
            await set(ref(rtdb, `users/${cred.user.uid}`), {
                ...data,
                dibuatPada: Date.now(),
            });
            setProfile(data);
        } catch (e) {
            await deleteUser(cred.user).catch(() => { });
            throw e;
        }
    };

    const logout = async () => {
        await signOut(auth);
    };

    return (
        <AuthContext.Provider
            value={{ user, profile, loading, login, register, logout }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth harus dipakai di dalam AuthProvider");
    return ctx;
}