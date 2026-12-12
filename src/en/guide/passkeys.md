# Passkeys and API keys

Use a **passkey** saved on a device or in a password manager to sign in and confirm actions. Site owners can also issue **API keys** to let scripts and apps call selected endpoints. Adding a passkey is optional.

## Add a passkey and sign in {#login}

1. Sign in as usual. Select **Account** from the avatar menu at the top right, or open **Appearance & Settings → Account & Security**.
2. Select **Add passkey** and give it a recognizable name. Regular users can verify with their current password, an existing passkey or a fresh authorization from a linked provider. Site owners should check [owner verification](#owner) first.
3. If **Continue** appears, select it within two minutes. Follow the prompts to save the passkey on a device or in a password manager.
4. Open the same URL in a browser where you are signed out and select **Sign in with a passkey**. No email address is required. Owners and regular users follow the same sign-in flow. The device may still request a fingerprint, face scan or PIN.

Under **Account & Security**, check when a passkey was last used, rename it or remove it. Confirm removal with another passkey. Regular users can also use their current password or a linked provider. Delete any saved copy from the device or password manager separately.

::: tip If a passkey is unavailable
Use a browser that supports WebAuthn. Check that the scheme, hostname and port match the original site and that your device has a screen lock or PIN. Use HTTPS in production. Local development can use `http://localhost`. For separate frontend and API origins, add the frontend origin to the Worker’s `cors_allowed_origins`. [Test another sign-in method](./migration#backup) before changing the site URL.
:::

## Approve sensitive actions as the owner {#owner}

The Worker’s `admin` setting identifies the site owner. Enter the current owner password when adding the first passkey. The new passkey will be labeled **Sign-in & sensitive actions**. If you already have passkeys, follow the [upgrade steps](#upgrade).

- Creating or rotating an API key, disabling password sign-in and deleting the owner account each require fresh approval with an authorized passkey, even after passkey sign-in.
- Once enrolled, changing the owner password requires the current password and an authorized passkey. Adding a backup also requires approval with an authorized passkey.
- Add a backup on another device and test sign-in. Removing an owner passkey requires a different authorized passkey. If the limit is 1, [raise it](#settings) first.

## Upgrade existing owner passkeys {#upgrade}

Open **Account & Security** on the original site. Follow the label beside each passkey. The upgrade preserves existing API tokens.

| Label | What to do |
| --- | --- |
| API only | Start here. Select **Verify & migrate** and use the selected passkey to confirm. Migrate each separately. After migration it works for sign-in and sensitive actions. |
| Sign-in only | You can keep signing in. To grant approval rights, select **Enable sensitive actions**. If all your passkeys are for sign-in only, enter your current owner password and verify with the selected passkey the first time. If you already have an authorized passkey, use it to approve the change. |
| Sign-in & sensitive actions | Use this passkey directly. No separate API passkey is needed. |

## Manage site-wide sign-in methods {#settings}

Open **Admin → System Settings → General → Sign-in methods**.

| Setting | Default | Effect |
| --- | --- | --- |
| Passkey sign-in | On | Turning it off keeps saved passkeys. Owners still need a passkey for sensitive actions. |
| Allow adding passkeys | On | Turning it off stops regular users from adding passkeys. Existing ones remain, and owners can still add passkeys. |
| Passkeys per account | 10 | Choose 1–20. Lowering the limit keeps existing passkeys. |
| Password sign-in | On | Only the owner can change this. Turning it off also pauses email and password sign-up and `POST /api/user/add`. |

**Before disabling password sign-in**, enable both passkey switches and check that every active account has a passkey or a linked, working sign-in provider. The owner must have signed in with a passkey on this site. Approving a sensitive action alone does not count as sign-in. Select **Verify and turn off** and approve the change.

Both passkey switches must stay on while password sign-in is off. When removing a passkey, keep at least one. Owners must also keep a passkey they have used to sign in on this site.

## Manage owner API keys {#api-keys}

1. As the owner, open **Admin → API Keys → Create key**. If you see **Go to Account & security** instead, add or [upgrade a passkey](#upgrade) first.
2. Create a separate key for each app. Choose a lifetime and [the endpoints it needs](../api/api-doc#api-key-scopes). For example, **Read only** grants access to the owner’s mailbox and message lists. **Message lists can include bodies and attachment details by default.** Grant this only to apps that need to read them.
3. Select **Verify and create**. Save the full `km_` token in a secret manager before closing the dialog. It appears only once. Set the request header as shown in the [API example](../api/api-doc#api-keys).
4. Under **Permission check**, choose a key and endpoint, then select **Simulate**. This checks the key’s status and permissions without sending a request.

Use the key list to edit names and permissions, pause a key or resume it. **Rotate key** invalidates the old token immediately and preserves permissions and expiry. Update the app with the new token. For an overlap period, choose **Create similar key**, switch the app to the new key and verify it before revoking the old one. **Revoke permanently** cannot be undone. The record stays in the list.
