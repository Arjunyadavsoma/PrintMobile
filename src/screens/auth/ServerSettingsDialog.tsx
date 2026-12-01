/**
 * Server settings dialog: sets, validates, persists and applies the API
 * endpoint. This is how the app connects to a real Printelyx deployment —
 * there is no compiled-in default hostname (see ADR-001 / TD-002).
 */
import React, {useEffect, useState} from 'react';
import {Button, Dialog, TextInput, useSnackbar} from '../../design-system';
import {getEnv, getEnvironmentMode, isValidHttpUrl, productionUrlRejectionReason, setRuntimeApiBaseUrl} from '../../config/env';
import {bootstrapApp} from '../../services/boot';
import {persistApiBaseUrl} from '../../services/storage/settings';
import {useAppStore} from '../../stores/app';

export function ServerSettingsDialog({visible, onClose}: {visible: boolean; onClose: () => void}) {
  const [url, setUrl] = useState('');
  const [issue, setIssue] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const {show: showSnackbar} = useSnackbar();
  const setApiConfigured = useAppStore(s => s.setApiConfigured);

  useEffect(() => {
    if (visible) {
      setUrl(getEnv().apiBaseUrl);
      setIssue(null);
    }
  }, [visible]);

  const save = async () => {
    const trimmed = url.trim();
    if (trimmed !== '' && !isValidHttpUrl(trimmed)) {
      setIssue('Enter a valid http(s) URL, e.g. https://api.example.com');
      return;
    }
    // Release builds enforce the production rules — give the exact reason.
    const productionReason =
      getEnvironmentMode() === 'production' && trimmed !== '' ? productionUrlRejectionReason(trimmed) : null;
    if (productionReason === 'not-https') {
      setIssue('Release builds require HTTPS server addresses.');
      return;
    }
    if (productionReason === 'private-host') {
      setIssue('Release builds cannot use localhost or LAN addresses.');
      return;
    }
    if (productionReason === 'host-not-allowed') {
      setIssue('This server address is not an approved Printelyx production host.');
      return;
    }
    setSaving(true);
    try {
      const normalized = trimmed === '' ? null : trimmed;
      if (!setRuntimeApiBaseUrl(normalized)) {
        setIssue('Enter a valid http(s) URL, e.g. https://api.example.com');
        setSaving(false);
        return;
      }
      await persistApiBaseUrl(normalized);
      const result = await bootstrapApp();
      setApiConfigured(result.apiConfigured);
      showSnackbar(
        result.apiConfigured ? 'Server address saved and applied.' : 'Server address cleared.',
        result.apiConfigured ? 'success' : 'info',
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog visible={visible} title="Printelyx server" message="Address of the Printelyx SaaS API this app connects to." onClose={onClose}>
      <TextInput
        value={url}
        onChangeText={text => {
          setUrl(text);
          setIssue(null);
        }}
        placeholder="https://api.example.com"
        autoCapitalize="none"
        keyboardType="url"
        error={issue}
        hint="Leave empty to disconnect. The address is stored on this device only."
      />
      <Button label="Save" onPress={save} loading={saving} style={{marginTop: 8}} />
    </Dialog>
  );
}
