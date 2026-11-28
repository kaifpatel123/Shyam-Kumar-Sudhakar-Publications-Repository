# Shyam-Kumar-Sudhakar-Publications-Repository

Static website for Dr. Shyam Kumar Sudhakar, including an editor dashboard at
`/admin.html`. Public pages read published content from Firestore; only the
verified administrator emails configured in `firestore.rules` can edit it.

## Enable the profile dashboard

The site uses the existing Firebase project `shyam-kumar-sudhakar-website`.
The dashboard stays unavailable until these one-time Firebase steps are complete:

1. In the Firebase console, register a Web app for the project. Copy its
   `apiKey` and `appId` into `public/firebase-config.js`. The Firebase web
   configuration is public; never put service-account keys in the website.
2. Create a Cloud Firestore database for the project.
3. In Authentication, enable Email/Password and its Email link (passwordless)
   option. Add `shyam-kumar-sudhakar-publications-r.vercel.app` to the
   authorized domains.
4. Deploy the Firestore security rules from the repository root:

   ```powershell
   npx firebase-tools deploy --only firestore:rules --project shyam-kumar-sudhakar-website
   ```

5. Push the website changes to GitHub and wait for Vercel to deploy them.
   Prof. Shyam can then open `/admin.html`, request a sign-in link at
   `shyamkumar.sudhakar@krea.edu.in` or `kaif_patel.sias24@krea.ac.in`, and
   edit the profile, research, publications, news, and teaching sections.

The initial values in `public/content.json` are loaded into the dashboard when
no Firestore content document exists. The first save publishes them to the
public website. Firestore rules allow public reads for the website content and
restrict writes to the verified administrator accounts listed in
`firestore.rules`.
