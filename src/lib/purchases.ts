import Purchases, { PurchasesPackage, CustomerInfo } from 'react-native-purchases';
import { Platform } from 'react-native';

const REVENUECAT_API_KEY_IOS = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '';
const REVENUECAT_API_KEY_ANDROID = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '';

export const ENTITLEMENT_ID = 'premium';
export const PRODUCT_ID_LIFETIME = 'fartcounter_premium_lifetime';

// DEV MODE: Set to true to bypass RevenueCat and test premium features
export const DEV_MODE = __DEV__ || true;

let isConfigured = false;

export async function configurePurchases(userId?: string): Promise<void> {
  if (isConfigured) return;
  
  // Skip RevenueCat in dev mode
  if (DEV_MODE) {
    console.log('RevenueCat skipped (DEV_MODE)');
    isConfigured = true;
    return;
  }

  const apiKey = Platform.OS === 'ios' ? REVENUECAT_API_KEY_IOS : REVENUECAT_API_KEY_ANDROID;
  
  if (!apiKey) {
    console.warn('RevenueCat API key not configured');
    return;
  }

  try {
    Purchases.configure({ apiKey });
    
    if (userId) {
      await Purchases.logIn(userId);
    }
    
    isConfigured = true;
  } catch (error) {
    console.error('Failed to configure RevenueCat:', error);
  }
}

export async function checkPremiumStatus(): Promise<boolean> {
  // In dev mode, return false (use store's devPremium instead)
  if (DEV_MODE) {
    return false;
  }
  
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
  } catch (error) {
    console.error('Failed to check premium status:', error);
    return false;
  }
}

export async function getOfferings(): Promise<PurchasesPackage[]> {
  // In dev mode, return empty (premium toggled via settings)
  if (DEV_MODE) {
    return [];
  }
  
  try {
    const offerings = await Purchases.getOfferings();
    if (offerings.current && offerings.current.availablePackages.length > 0) {
      return offerings.current.availablePackages;
    }
    return [];
  } catch (error) {
    console.error('Failed to get offerings:', error);
    return [];
  }
}

export async function purchasePackage(pkg: PurchasesPackage): Promise<{ success: boolean; customerInfo?: CustomerInfo; error?: string }> {
  // In dev mode, always succeed
  if (DEV_MODE) {
    return { success: true };
  }
  
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    const isPremium = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
    
    return {
      success: isPremium,
      customerInfo,
    };
  } catch (error: any) {
    if (error.userCancelled) {
      return { success: false, error: 'cancelled' };
    }
    console.error('Purchase failed:', error);
    return { success: false, error: error.message || 'Purchase failed' };
  }
}

export async function restorePurchases(): Promise<{ success: boolean; isPremium: boolean; error?: string }> {
  // In dev mode, return success with false (use store toggle)
  if (DEV_MODE) {
    return { success: true, isPremium: false };
  }
  
  try {
    const customerInfo = await Purchases.restorePurchases();
    const isPremium = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
    
    return {
      success: true,
      isPremium,
    };
  } catch (error: any) {
    console.error('Restore failed:', error);
    return {
      success: false,
      isPremium: false,
      error: error.message || 'Restore failed',
    };
  }
}

export async function identifyUser(userId: string): Promise<void> {
  if (DEV_MODE) return;
  
  try {
    await Purchases.logIn(userId);
  } catch (error) {
    console.error('Failed to identify user:', error);
  }
}

export async function logoutUser(): Promise<void> {
  if (DEV_MODE) return;
  
  try {
    await Purchases.logOut();
  } catch (error) {
    console.error('Failed to logout user:', error);
  }
}
