import '@totejs/walletkit/styles.css';
import { createConfig, WagmiConfig } from 'wagmi';
import { bscChain, greenFieldChain } from '@/context/WalletConnectContext/chains';
import { getDefaultConfig, WalletKitOptions, WalletKitProvider } from '@totejs/walletkit';
import { Text } from '@totejs/uikit';
import { GREENFIELD_CHAIN_ID } from '@/base/env';
import { metaMask, trustWallet, walletConnect } from '@totejs/walletkit/wallets';
import * as Sentry from '@sentry/nextjs';
import { reportEvent } from '@/utils/gtag';
import { ReactNode } from 'react';
import { customTheme } from '@/base/theme/wallet';
import { DCLink } from '@/components/common/DCLink';

const walletConnectProjectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID?.trim() ?? '';

if (typeof window !== 'undefined' && !walletConnectProjectId) {
  // eslint-disable-next-line no-console
  console.warn(
    'WalletConnect is disabled. Set NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID before building dcellar-web-ui.',
  );
}

const config = createConfig(
  getDefaultConfig({
    chains: [bscChain, greenFieldChain],
    appName: 'Connect a Wallet',
    autoConnect: true,
    walletConnectProjectId,
    connectors: [trustWallet(), metaMask(), ...(walletConnectProjectId ? [walletConnect()] : [])],
  }),
);

const options: WalletKitOptions = {
  initialChainId: GREENFIELD_CHAIN_ID,
  closeModalAfterConnected: false,
  closeModalOnEsc: false,
  closeModalOnOverlayClick: false,
  disclaimer: (
    <Text>
      By connecting your wallet, you agree to our{' '}
      <DCLink whiteSpace={'nowrap'} target="_blank" href="/terms" color={'readable.secondary'}>
        Terms of Use
      </DCLink>
      .
    </Text>
  ),
  onClickWallet(connector) {
    if (!connector?.name) return;
    const name = connector.name.toLowerCase().replace(/\s+/, '_');
    reportEvent({ name: `dc.walletconnect.modal.${name}.click` });
    return true;
  },
  onError(error, description) {
    Sentry.withScope((scope) => {
      scope.setTag('Component', 'WalletConnectProvider');
      Sentry.captureMessage(
        JSON.stringify({
          error,
          description,
        }),
      );
    });
  },
};

export interface WalletConnectProviderProps {
  children: ReactNode;
}

export function WalletConnectProvider(props: WalletConnectProviderProps) {
  const { children } = props;

  return (
    <WagmiConfig config={config}>
      <WalletKitProvider
        options={options}
        mode={'light'}
        customTheme={customTheme}
        debugMode={process.env.NODE_ENV === 'development'}
      >
        {children}
      </WalletKitProvider>
    </WagmiConfig>
  );
}
