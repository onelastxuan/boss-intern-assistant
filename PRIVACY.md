# BossIntern privacy policy | 多平台版隐私政策

**固定链接 / Permanent URL** — [BossIntern privacy policy](https://github.com/onelastxuan/boss-intern-assistant/blob/main/PRIVACY.md)

本说明适用于多平台版扩展。搜索、批量沟通与申请会向所选网站及招聘方提供相应信息。启用图片简历发送、AI 或邮件服务前，请核对简历、接收方和配置。重置本轮统计不删除投递记录，也不能恢复平台额度。[独立精简版政策](edge/PRIVACY.md) · [旧版通用说明](docs/PRIVACY-legacy.md)

This policy covers the multi-platform extension distributed via GitHub and the corresponding Microsoft Edge package. It does not cover the separate lightweight edition, desktop software or the independent practices of companion services. The manifest section follows the source in this repository. Store rollouts may lag behind it. The data flows below were reviewed for 1.8.12.

从 1.8.13 起，点击复制 AI 配置指令时，扩展从 GitHub Pages 请求公开纯文本。GitHub 可接收 IP 地址等常规请求信息。请求不附带 Cookie、简历或插件设置。获取失败时使用内置说明。复制只写入剪贴板，粘贴给其他服务由用户决定。

Starting with 1.8.13, clicking the AI setup copy button requests public plain text from GitHub Pages. GitHub receives ordinary request metadata such as the IP address. The request excludes cookies, resumes and extension settings. A bundled copy is used on failure. The extension copies text to the clipboard and does not send it to an AI service through this button.

<!-- manifest:start -->
**Extension manifest version 1.8.13** (multi-platform edition)

- Required permissions — `alarms`, `storage`, `scripting`, `activeTab`, `nativeMessaging`
- Optional permissions — None
- Required website access — `https://*.myworkdayjobs.com/*`, `https://*.myworkdaysite.com/*`, `https://jobs.smartrecruiters.com/*`, `https://careers.smartrecruiters.com/*`, `https://api.smartrecruiters.com/*`, `https://www.nowcoder.com/jobs/*`, `https://open.shixiseng.com/*`, `https://job-boards.greenhouse.io/*`, `https://jobs.lever.co/*`, `https://boards-api.greenhouse.io/*`, `https://api.lever.co/*`, `https://www.zhipin.com/*`
- Optional website access — `https://*/*`, `http://127.0.0.1/*`, `http://localhost/*`
- Automatic page scripts — `https://*.myworkdayjobs.com/*`, `https://*.myworkdaysite.com/*`, `https://jobs.smartrecruiters.com/*`, `https://www.nowcoder.com/jobs/*`, `https://job-boards.greenhouse.io/*`, `https://jobs.lever.co/*`, `https://www.zhipin.com/web/geek/job*`

<!-- manifest:end -->

Storage keeps settings and task records. Alarms schedule queue checks and configuration refreshes. Scripting, activeTab and site access support reading job pages and interacting with forms. Native messaging connects to the mail companion. Optional HTTPS access accommodates user-selected services and application sites. A permission pattern describes possible access, not a list of actual transfers.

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

Opening the popup can automatically check login status by requesting pages or account information from BOSS Zhipin, Nowcoder and Shixiseng, even before you start a batch. These requests can use existing site sessions. Nowcoder searches enter your terms into the internship search field and can clear a previously selected job category. Search terms may appear in URLs and browser history. Search tabs may remain open.

When BOSS image delivery is enabled, the extension can select a saved resume image and send it in recruiter chat along with a greeting. The recipient can see the contents of the image, including any contact details or codes you leave visible. Review images and disable automatic image delivery if you do not want them sent.

Supported services include BOSS Zhipin, Nowcoder, Shixiseng, Workday, SmartRecruiters, Greenhouse and Lever. The extension can request additional site access for Shixiseng web pages and application forms on zhiye.com, mokahr.com and hotjob.cn.

Searches can send filters and job or company identifiers. Filling a form makes the entered details available to that website, even before submission. Depending on the action, a site and the relevant employer or recruiter may receive your greeting, contact details, application answers, uploaded PDF or a resume selected through the site. Automated batches can proceed without a separate prompt for every job. Review the selected channels, filters and resume before starting.

If you configure the Shixiseng merchant integration, the extension uses the merchant secret to calculate a signature locally. Requests to Shixiseng can include the application ID, timestamp, signature, bound user ID and authorization token as applicable.

### Optional AI services

You choose the model endpoint. The extension can request access to an HTTPS origin or a local service on localhost or 127.0.0.1. Importing a configuration can immediately test the endpoint and enable AI screening after a successful test. Verify the endpoint before importing a file. A test can send the API key, model name and a test prompt.

Depending on the feature, subsequent requests may include instructions, job goals, resume skill terms, greeting context, resume text or a profile summary, job descriptions, employer names, industry, company size and financing details. With AI screening enabled, refreshing or automatically searching for jobs can trigger requests without another prompt. Some resume workflows mask common phone numbers and email addresses. Names, other identifiers and unrecognized contact details may remain. A local endpoint may itself forward requests depending on its configuration.

### Optional email delivery

You can organize recipient lists and prepare email drafts locally. Checking a sending account or sending mail uses a separately installed native mail companion. The extension can ask the companion for the sender address. For delivery, it passes the sender, recipient, subject, body and resume PDF to the companion for transmission through the configured SMTP service to the recipient. An AI request to prepare text is a separate transfer described above.

You can authorize sending without preview. The outgoing queue can continue after you close the workspace while Edge is running. A periodic alarm checks active work, and the extension checks the queue on startup or installation. Missing session data or an uncertain delivery result can interrupt processing. Check sent mail before retrying.

### Updates, sharing and support

The update button opens the Edge store listing. The web and GitHub links open GitHub Pages and GitHub Releases respectively. The three-site search shortcut opens BOSS Zhipin, Nowcoder and Shixiseng in background tabs. The popup stores the selected major locally and uses built-in templates to suggest editable keywords. Its search button opens only selected channels. These sites receive the search term in the URL, and BOSS may receive the first city and site filters. Each destination receives ordinary browser request information and may use your existing session.

Sharing tools can copy text to your clipboard, open a publishing page or pass share text and a link to a sharing service such as Weibo. This edition does not run automated Xiaohongshu post collection. A manual sharing link remains. Review anything you choose to share, export or send to support.

The extension can use bundled matching rules. If a remote configuration URL is set and accessible, a scheduled check every 12 hours or a manual refresh can request JSON rules and model parameters. The server can receive the browser request and a cached ETag. The extension stores the configuration, ETag and update metadata locally.

Network services may receive connection information such as your IP address. Each website, model provider, mail service and companion program controls its own processing and retention. This policy does not specify their retention periods or guarantee how they handle information after receiving it.

## Local storage and retention

- **Persistent extension storage** (`chrome.storage.local` and `localStorage`) can retain profiles, resume PDFs, images, filenames, greeting templates, summaries, preferences, model endpoint settings, email lists, job links, application records, queue status and logs across browser restarts. Base64 encoding of a PDF is not encryption. Records may remain until replaced, cleared or removed with the extension. Old collection records from a previous installation may remain locally. This version does not resume those collection tasks.
- **Session storage and page memory** hold model credentials, active task information and outgoing mail payloads, including attachments. The separate AI matching settings can save the endpoint, model and API key in persistent extension storage. Closing the browser or disabling matching does not reliably remove a saved key. Clear the key and save the settings, or remove the extension data. Clearing a session does not erase persistent records or the original files you imported.
- **Optional local statistics** are off by default. When enabled, the extension records days of use and the timing of the first confirmed contact or application. It displays a summary you can copy for feedback. This feature does not automatically upload the summary.

## Your controls

1. Stop active tasks before changing settings or removing the extension. Stopping a queue cannot recall a submitted application or an email already handed off for delivery.
2. Disable AI screening, clear model authorization and review optional website access in Edge's extension settings. Revoke a key with its provider if necessary. Removing site access can prevent related features from working.
3. Edit saved lists and profiles as needed. Turn off optional statistics to remove their local record. Back up anything you need before clearing extension data or uninstalling the extension.
4. Manage exported files, configuration files and companion settings separately. Removing local records does not delete copies held by websites, employers, AI providers or mail services. Contact the relevant recipient or provider about those copies.

For privacy questions or help locating local records, email [399962868a@gmail.com](mailto:399962868a@gmail.com). Please omit passwords, API keys, authentication tokens and full resumes from support messages.

## Application counts

The extension stores daily attempt counts by channel and dated confirmation records, including Nowcoder and Shixiseng job IDs. Attempts can be reserved before submission. The toolbar shows confirmed activity. Daily totals follow Beijing time and only reflect this browser profile. They cannot verify the platform’s remaining allowance. Resetting the displayed round saves a local baseline without restoring website quotas, erasing daily counts or deleting duplicate-prevention records. Older application records can persist across days.
