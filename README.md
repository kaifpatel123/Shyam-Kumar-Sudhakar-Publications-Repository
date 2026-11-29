# Shyam-Kumar-Sudhakar-Publications-Repository

Static website for Dr. Shyam Kumar Sudhakar, including an editor dashboard at
`/admin.html`. The production site is `https://shyam-sudhakar.vercel.app`.
Public pages read published content from Firestore; only the
verified administrator emails configured in `firestore.rules` can edit it.

## Enable the profile dashboard

The site uses the existing Firebase project `shyam-kumar-sudhakar-website`.
The dashboard stays unavailable until these one-time Firebase steps are complete:

1. In the Firebase console, register a Web app for the project. Copy its
   `apiKey` and `appId` into `public/firebase-config.js`. The Firebase web
   configuration is public; never put service-account keys in the website.
2. Create a Cloud Firestore database for the project.
3. In Authentication, enable Email/Password sign-in and add
   `shyam-sudhakar.vercel.app` and
   `shyam-kumar-sudhakar-publications-r.vercel.app` to the authorized domains.
4. Deploy the Firestore security rules from the repository root:

   ```powershell
   npx firebase-tools deploy --only firestore:rules --project shyam-kumar-sudhakar-website
   ```

5. In Authentication > Users, create and verify accounts for
   `shyamkumar.sudhakar@krea.edu.in` and `kaif_patel.sias24@krea.ac.in`. Each
   administrator should use a separate, strong password. Do not put passcodes
   in the website source.
6. Push the website changes to GitHub and wait for Vercel to deploy them.
   Administrators can select **Admin** on the home page or open `/admin.html`,
   then sign in with their own email and passcode. Password reset instructions
   can be requested from the same sign-in form. In the Profile tab, use
   **Clickable links in introduction** to pair exact phrases with their URLs.

The initial values in `public/content.json` are loaded into the dashboard when
no Firestore content document exists. The first save publishes them to the
public website. Firestore rules allow public reads for the website content and
restrict writes to the verified administrator accounts listed in
`firestore.rules`.
