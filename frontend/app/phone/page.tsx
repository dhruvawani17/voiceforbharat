import { headers } from 'next/headers';
import { PhoneApp } from '@/components/app/phone-app';
import { getAppConfig } from '@/lib/utils';

export default async function PhonePage() {
  const hdrs = await headers();
  const appConfig = await getAppConfig(hdrs);

  return <PhoneApp appConfig={appConfig} />;
}
