# BossIntern Privacy Policy for Microsoft Edge 1.8.5

This policy applies only to version 1.8.5 of the BossIntern extension for Microsoft Edge. It describes what the extension reads, stores and sends to help you search for jobs, manage applications and contact recruiters. Other versions, the desktop application and separately installed companion programs are outside its scope. The sections below explain what the extension exchanges with those programs.

**Contact** — [399962868a@gmail.com](mailto:399962868a@gmail.com)

## What information the extension uses

| Category | Examples and purpose |
| --- | --- |
| Identity, contact details and location | Your name, email, phone number, home city, preferred job locations and information in your resume or application profile help match jobs and complete applications. City fields use information you provide or that appears on job pages. This version does not request browser GPS location. |
| Authentication information | Model API keys, optional Shixiseng merchant credentials, account identifiers, signatures and access tokens authenticate requests. Recruiting sites can also recognize your existing browser login when the extension interacts with their pages. |
| Personal communications | Recruiter addresses, greetings, email subjects, message bodies, attachments and delivery status support outreach and duplicate prevention. |
| Website content and job-related browsing records | Job titles, employers, descriptions, pay ranges, page links, form fields, page status and application responses support filtering, form filling and tracking. The extension records some job URLs and timestamps without requesting access to your full browser history. |
| Activity and preferences | Search terms, company filters, selections, application attempts, results, queue progress and diagnostic logs help manage tasks. Optional usage statistics are described below. |

Imported files and free-text fields may contain additional personal information. Review them before using them in applications, emails or AI requests.

## When information leaves your browser

### Recruitment websites and employers

On matching recruitment pages, packaged scripts can run when the page loads, read job information and show application status. This can happen before you start a new task. When you use search, application or batch features, the extension can open tabs, query job services, read listings and use your signed-in session to interact with the site.

Supported services include BOSS Zhipin, Nowcoder, Shixiseng, Workday, SmartRecruiters, Greenhouse and Lever. The extension can request additional site access for Shixiseng web pages and application forms on zhiye.com, mokahr.com and hotjob.cn.

Searches can send filters and job or company identifiers. Filling a form makes the entered details available to that website, even before submission. Depending on the action, a site and the relevant employer or recruiter may receive your greeting, contact details, application answers, uploaded PDF or a resume selected through the site. Automated batches can proceed without a separate prompt for every job. Review the selected channels, filters and resume before starting.

If you configure the Shixiseng merchant integration, the extension uses the merchant secret to calculate a signature locally. Requests to Shixiseng can include the application ID, timestamp, signature, bound user ID and authorization token as applicable.

### Optional AI services

You choose the model endpoint. The extension can request access to an HTTPS origin or a local service on localhost or 127.0.0.1. Importing a configuration can immediately test the endpoint and enable AI screening after a successful test. Verify the endpoint before importing a file. A test can send the API key, model name and a test prompt.

Depending on the feature, subsequent requests may include instructions, job goals, resume text or a profile summary, job descriptions, employer names, industry, company size and financing details. With AI screening enabled, refreshing or automatically searching for jobs can trigger requests without another prompt. Some resume workflows mask common phone numbers and email addresses. Names, other identifiers and unrecognized contact details may remain. A local endpoint may itself forward requests depending on its configuration.

### Optional email delivery

You can organize recipient lists and prepare email drafts locally. Checking a sending account or sending mail uses a separately installed native mail companion. The extension can ask the companion for the sender address. For delivery, it passes the sender, recipient, subject, body and resume PDF to the companion for transmission through the configured SMTP service to the recipient. An AI request to prepare text is a separate transfer described above.

You can authorize sending without preview. The outgoing queue can continue after you close the workspace while Edge is running. A periodic alarm checks active work, and the extension checks the queue on startup or installation. Missing session data or an uncertain delivery result can interrupt processing. Check sent mail before retrying.

### Updates, sharing and support

The update button opens the Edge store listing. The web and GitHub links open GitHub Pages and GitHub Releases respectively. The three-site search shortcut opens BOSS Zhipin, Nowcoder and Shixiseng in background tabs. The popup stores the selected major locally and uses built-in templates to suggest editable keywords. Its search button opens only selected channels. These sites receive the search term in the URL, and BOSS may receive the first city and site filters. Each destination receives ordinary browser request information and may use your existing session.

Sharing tools can copy text to your clipboard, open a publishing page or pass share text and a link to a sharing service such as Weibo. Version 1.8.5 removes automated Xiaohongshu searches and post collection. A manual sharing link remains. Review anything you choose to share, export or send to support.

Network services may receive connection information such as your IP address. Each website, model provider, mail service and companion program controls its own processing and retention. This policy does not specify their retention periods or guarantee how they handle information after receiving it.

## Local storage and retention

- **Persistent extension storage** (`chrome.storage.local` and `localStorage`) can retain profiles, resume PDFs and filenames, summaries, preferences, model endpoint settings, email lists, job links, application records, queue status and logs across browser restarts. Base64 encoding of a PDF is not encryption. Records may remain until replaced, cleared or removed with the extension. Old collection records from a previous installation may remain locally. This version does not resume those collection tasks.
- **Session storage and page memory** hold model credentials, active task information and outgoing mail payloads, including attachments. Model settings can persist separately from the session key. Clearing a session does not erase persistent records or the original files you imported.
- **Optional local statistics** are off by default. When enabled, the extension records days of use and the timing of the first confirmed contact or application. It displays a summary you can copy for feedback. This feature does not automatically upload the summary.

## Your controls

1. Stop active tasks before changing settings or removing the extension. Stopping a queue cannot recall a submitted application or an email already handed off for delivery.
2. Disable AI screening, clear model authorization and review optional website access in Edge's extension settings. Revoke a key with its provider if necessary. Removing site access can prevent related features from working.
3. Edit saved lists and profiles as needed. Turn off optional statistics to remove their local record. Back up anything you need before clearing extension data or uninstalling the extension.
4. Manage exported files, configuration files and companion settings separately. Removing local records does not delete copies held by websites, employers, AI providers or mail services. Contact the relevant recipient or provider about those copies.

For privacy questions or help locating local records, email [399962868a@gmail.com](mailto:399962868a@gmail.com). Please omit passwords, API keys, authentication tokens and full resumes from support messages.

The extension stores separate local daily attempt counters (150 for BOSS Zhipin, 100 for Nowcoder and 100 for Shixiseng) per extension profile, resetting on the Beijing calendar day. The counter reserves attempts before submission and does not indicate success.


The toolbar displays daily confirmed activity. The extension stores Nowcoder and Shixiseng job IDs locally for daily deduplication, replacing this counter on the next confirmed event on a different Beijing date.
