'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { FREESHIP_THRESHOLD, SHIPPING_FEE } from '@/data/catalog';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export interface CartItem {
  cartKey: string;
  id: string;
  sku: string;
  name: string;
  category?: 'necklaces' | 'bracelets' | 'rings' | 'earrings' | 'sets';
  price: number;
  image: string;
  material: string;
  size: string;
  variantId?: string;
  variantName?: string;
  charmIds: string[];
  charmNames: string[];
  engraving: string;
  qty: number;
}

export interface SavedStudioBuild {
  id: string;
  baseId: string;
  baseName: string;
  material: string;
  size: string;
  charmIds: string[];
  engraving: string;
  totalPrice: number;
  createdAt: string;
}

export interface AstrixUser {
  name: string;
  email: string;
  provider: 'google' | 'email';
}

export type ActiveOverlay = 'search' | 'wishlist' | 'cart' | 'account' | 'charm-guide' | null;

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[];
  recentlyViewed: string[];
  savedBuilds: SavedStudioBuild[];
  user: AstrixUser | null;
  activeOverlay: ActiveOverlay;
  highlightedCharmId: string | null;
  toastMessage: string | null;
  hydrated: boolean;
  isAdmin: boolean;
  adminModeActive: boolean;
  setAdminModeActive: (active: boolean) => void;
  refreshAdminAuth: () => Promise<boolean>;
  cartCount: number;
  cartSubtotal: number;
  shippingFee: number;
  cartGrandTotal: number;
  freeshipRemaining: number;
  freeshipProgress: number;
  openOverlay: (overlay: ActiveOverlay, charmId?: string | null) => void;
  closeOverlays: () => void;
  addToCart: (item: Omit<CartItem, 'qty'>, openCartAfter?: boolean) => void;
  updateCartQty: (cartKey: string, delta: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  trackViewedProduct: (productId: string) => void;
  saveStudioBuild: (build: Omit<SavedStudioBuild, 'id' | 'createdAt'>) => void;
  removeSavedBuild: (buildId: string) => void;
  signInWithGoogle: (fallbackProfile?: { name: string; email: string }) => Promise<void>;
  signInWithEmail: (
    name: string,
    email: string,
    password?: string,
    mode?: 'login' | 'signup'
  ) => Promise<void>;
  signOut: () => Promise<void>;
  showToast: (msg: string) => void;
  lang: 'vi' | 'en';
  setLang: (lang: 'vi' | 'en') => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = 'astrix_cart_v1';
const WISHLIST_KEY = 'astrix_wishlist';
const RECENT_KEY = 'astrix_recent_v1';
const BUILDS_KEY = 'astrix_saved_builds_v1';
const USER_KEY = 'astrix_user_v1';
const LANG_KEY = 'astrix_lang_v1';
const THEME_KEY = 'astrix_theme_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [savedBuilds, setSavedBuilds] = useState<SavedStudioBuild[]>([]);
  const [user, setUser] = useState<AstrixUser | null>(null);
  const [lang, setLangState] = useState<'vi' | 'en'>('vi');
  const [theme, setThemeState] = useState<'light' | 'dark'>('light');
  const [hydrated, setHydrated] = useState(false);

  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>(null);
  const [highlightedCharmId, setHighlightedCharmId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminModeActive, setAdminModeActive] = useState(false);

  const refreshAdminAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth', { cache: 'no-store' });
      const data = await res.json();
      const authed = Boolean(data?.authenticated);
      setIsAdmin(authed);
      if (authed) {
        setAdminModeActive(true);
      } else {
        setAdminModeActive(false);
      }
      return authed;
    } catch {
      return false;
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_KEY);
      if (rawCart) setCart(JSON.parse(rawCart));
      const rawWish = localStorage.getItem(WISHLIST_KEY);
      if (rawWish) setWishlist(JSON.parse(rawWish));
      const rawRecent = localStorage.getItem(RECENT_KEY);
      if (rawRecent) setRecentlyViewed(JSON.parse(rawRecent));
      const rawBuilds = localStorage.getItem(BUILDS_KEY);
      if (rawBuilds) setSavedBuilds(JSON.parse(rawBuilds));
      const rawUser = localStorage.getItem(USER_KEY);
      if (rawUser) setUser(JSON.parse(rawUser));
      const rawLang = localStorage.getItem(LANG_KEY);
      if (rawLang === 'en' || rawLang === 'vi') {
        setLangState(rawLang);
        document.documentElement.lang = rawLang;
      }
      const rawTheme = localStorage.getItem(THEME_KEY);
      if (rawTheme === 'dark' || rawTheme === 'light') {
        setThemeState(rawTheme);
        document.documentElement.dataset.theme = rawTheme;
      } else if (document.documentElement.dataset.theme === 'dark') {
        setThemeState('dark');
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
    void refreshAdminAuth();

    const supabase = getSupabaseClient();
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        const sUser = data.session?.user;
        if (sUser) {
          setUser({
            name: (sUser.user_metadata?.full_name as string) || sUser.email?.split('@')[0] || 'Khách hàng',
            email: sUser.email || '',
            provider: sUser.app_metadata?.provider === 'google' ? 'google' : 'email'
          });
        }
      });

      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        const sUser = session?.user;
        if (sUser) {
          setUser({
            name: (sUser.user_metadata?.full_name as string) || sUser.email?.split('@')[0] || 'Khách hàng',
            email: sUser.email || '',
            provider: sUser.app_metadata?.provider === 'google' ? 'google' : 'email'
          });
        }
      });
      return () => sub.subscription.unsubscribe();
    }
  }, [refreshAdminAuth]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed));
      localStorage.setItem(BUILDS_KEY, JSON.stringify(savedBuilds));
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
      else localStorage.removeItem(USER_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [cart, wishlist, recentlyViewed, savedBuilds, user, hydrated]);

  const openOverlay = useCallback((overlay: ActiveOverlay, charmId: string | null = null) => {
    setHighlightedCharmId(charmId);
    setActiveOverlay(overlay);
  }, []);

  const closeOverlays = useCallback(() => {
    setActiveOverlay(null);
    setHighlightedCharmId(null);
  }, []);

  const addToCart = useCallback(
    (item: Omit<CartItem, 'qty'>, openCartAfter = true) => {
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.cartKey === item.cartKey);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
          return next;
        }
        return [...prev, { ...item, qty: 1 }];
      });
      showToast(`Đã thêm "${item.name}" vào giỏ hàng`);
      if (openCartAfter) setActiveOverlay('cart');
    },
    [showToast]
  );

  const updateCartQty = useCallback((cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cartKey === cartKey ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Đã bỏ khỏi danh sách yêu thích' : 'Đã lưu vào danh sách yêu thích');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast]
  );

  const saveStudioBuild = useCallback(
    (build: Omit<SavedStudioBuild, 'id' | 'createdAt'>) => {
      const entry: SavedStudioBuild = {
        ...build,
        id: `build-${Date.now()}`,
        createdAt: new Date().toLocaleDateString('vi-VN')
      };
      setSavedBuilds((prev) => [entry, ...prev].slice(0, 12));
      showToast('Đã lưu mẫu tự phối vào Yêu thích');
    },
    [showToast]
  );

  const removeSavedBuild = useCallback((buildId: string) => {
    setSavedBuilds((prev) => prev.filter((b) => b.id !== buildId));
  }, []);

  const signInWithGoogle = useCallback(
    async (fallbackProfile?: { name: string; email: string }) => {
      const supabase = getSupabaseClient();
      if (supabase && isSupabaseConfigured && !fallbackProfile) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: typeof window !== 'undefined' ? window.location.href : undefined
          }
        });
        if (error) {
          showToast('Không thể kết nối Google OAuth: ' + error.message);
        }
        return;
      }

      if (fallbackProfile) {
        setUser({ name: fallbackProfile.name, email: fallbackProfile.email, provider: 'google' });
        setActiveOverlay(null);
        showToast(`Đã đăng nhập với Google (${fallbackProfile.name})`);
      }
    },
    [showToast]
  );

  const signInWithEmail = useCallback(
    async (
      name: string,
      email: string,
      password?: string,
      mode: 'login' | 'signup' = 'login'
    ) => {
      const cleanEmail = email.trim();
      const cleanName = name.trim() || cleanEmail.split('@')[0];
      const supabase = getSupabaseClient();

      if (supabase && isSupabaseConfigured) {
        if (!password || password.length < 6) {
          showToast('Vui lòng nhập mật khẩu tối thiểu 6 ký tự.');
          return;
        }
        if (mode === 'signup') {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: { full_name: cleanName },
              emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
            }
          });
          if (error) {
            showToast('Đăng ký thất bại: ' + error.message);
            return;
          }
          if (!data.session) {
            showToast('Đã gửi email xác nhận. Vui lòng kiểm tra hộp thư để kích hoạt tài khoản.');
            setActiveOverlay(null);
            return;
          }
          setActiveOverlay(null);
          showToast(`Chào mừng ${cleanName} đến với ASTRIX`);
          return;
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });
        if (error) {
          showToast('Email hoặc mật khẩu không đúng.');
          return;
        }
        setActiveOverlay(null);
        showToast('Đăng nhập thành công');
        return;
      }

      if (process.env.NODE_ENV === 'production') {
        showToast('Hệ thống xác thực chưa được cấu hình.');
        return;
      }

      setUser({ name: cleanName, email: cleanEmail, provider: 'email' });
      setActiveOverlay(null);
      showToast(`Chào mừng ${cleanName} đến với ASTRIX`);
    },
    [showToast]
  );

  const trackViewedProduct = useCallback((productId: string) => {
    setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 4));
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (supabase && isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } catch {
      // ignore network error on logout
    }
    setIsAdmin(false);
    setAdminModeActive(false);
    setUser(null);
    showToast('Đã đăng xuất tài khoản');
  }, [showToast]);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.qty, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.qty, 0), [cart]);
  const shippingFee = cartSubtotal === 0 || cartSubtotal >= FREESHIP_THRESHOLD ? 0 : SHIPPING_FEE;
  const cartGrandTotal = cartSubtotal + shippingFee;
  const freeshipRemaining = Math.max(0, FREESHIP_THRESHOLD - cartSubtotal);
  const freeshipProgress = Math.min(100, Math.round((cartSubtotal / FREESHIP_THRESHOLD) * 100));

  const value: StoreContextValue = {
    cart,
    wishlist,
    recentlyViewed,
    savedBuilds,
    user,
    activeOverlay,
    highlightedCharmId,
    toastMessage,
    hydrated,
    isAdmin,
    adminModeActive,
    setAdminModeActive,
    refreshAdminAuth,
    cartCount,
    cartSubtotal,
    shippingFee,
    cartGrandTotal,
    freeshipRemaining,
    freeshipProgress,
    openOverlay,
    closeOverlays,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    toggleWishlist,
    trackViewedProduct,
    saveStudioBuild,
    removeSavedBuild,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    showToast,
    lang,
    setLang: (nextLang: 'vi' | 'en') => {
      setLangState(nextLang);
      try {
        localStorage.setItem(LANG_KEY, nextLang);
        document.documentElement.lang = nextLang;
      } catch {}
    },
    theme,
    setTheme: (nextTheme: 'light' | 'dark') => {
      setThemeState(nextTheme);
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
        document.documentElement.dataset.theme = nextTheme;
      } catch {}
    },
    toggleTheme: () => {
      setThemeState((prev) => {
        const nextTheme = prev === 'dark' ? 'light' : 'dark';
        try {
          localStorage.setItem(THEME_KEY, nextTheme);
          document.documentElement.dataset.theme = nextTheme;
        } catch {}
        return nextTheme;
      });
    }
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
