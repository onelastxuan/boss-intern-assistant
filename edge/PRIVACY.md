# Privacy policy for BossIntern 1.7.11 for Microsoft Edge

This policy covers the 1.7.9 and 1.7.11 Edge extensions. Contact [399962868a@gmail.com](mailto:399962868a@gmail.com) for privacy questions.

## Reading recruitment pages

On supported pages of BOSS Zhipin, Nowcoder and Shixiseng, the extension automatically reads visible job listing details to display local labels. These can include the job title, employer, job location, financing information, job link or identifier and application status. Opening or refreshing the dashboard reads matching open lists in the current browser window. The extension uses page text and controls on job pages to check the job, detect login or verification prompts and look for receipts during a batch. Labels are estimates and can be inaccurate.

## Applying through your account

Automatic actions are off by default. Review the selected employers, platforms and positions, use the explicit consent and start button for web-launched searches, or check the consent box and start the batch in standalone mode. These steps authorize automated actions for that selection. Platforms can run concurrently. Individual applications in the batch may proceed without another prompt.

The extension opens job pages and operates site controls through your existing signed-in browser session. BOSS Zhipin can send its standard greeting and make your profile available to the recruiter. Nowcoder and Shixiseng can submit your on-site resume to the selected employers. Depending on the site and your settings, recipients may see your identity, contact details, education, experience, location and other information in your profile. Review your resume and visibility settings on each site first. Sites also receive ordinary web requests and connection information such as your IP address. Their handling of applications and messages is governed by their own policies.

This build does not import resume files, use a separate AI or mail service, or request your password or API key. It uses the recruiting sites' own interfaces. The extension does not independently verify which resume a site designates as its default.

## Local records and control

The dashboard holds selections and batch consent in memory. The extension stores job identifiers and confirmed or uncertain outcomes in local extension storage to prevent repeat actions. Identifiers can include a job path or an employer, job title and city. Records persist across restarts until cleared or the extension is removed. This build may consult older completed job IDs. It does not migrate or erase other historical data.

Use 撤回授权并停止 on the running dashboard to cancel further batch actions. Closing that dashboard also ends the queue. A request already dispatched may still complete. Check uncertain results directly with the platform. Stopping cannot recall messages or applications or delete copies held by recipients. Local listing labels continue independently. Disable the extension in Edge and reload affected pages to stop page analysis.

Use 清除本版去重记录 when idle to clear this version's local history. This can allow duplicate applications. Remove extension data separately to clear older local records. Contact the platform or employer about copies they hold.

## Local filtering preferences
The dashboard saves your internship or full-time selection and separate keyword lists for each mode in extension localStorage. Reset the current mode with 恢复默认. Clear both modes separately. Clearing duplicate records does not clear these settings. The extension estimates employment type from listing text. Ambiguous listings are excluded from automatic selection. Labels and filters may be inaccurate. The dashboard applies exclusions before selection and checks the selected rules again before automated actions.

## Current-page mode and preferences
When you open the dashboard from a supported page, the extension stores the source tab ID, site, path and list indicator in browser session storage for the current-window shortcut. Opening from another page replaces this reference. Current-page mode filters listings and preselects eligible jobs for review. It does not authorize submission. The extension can reuse an open matching detail page. Local preferences include cities, company priorities, per-batch limits, same-site intervals and company deduplication. The dashboard calculates exclusion counts locally. The optional web connection is described below.


## BOSS search preferences and salary display
Opening BOSS from the dashboard sends the selected job type to BOSS as a search parameter. The extension can also select the corresponding job-type filter on that page. This action does not initiate a conversation. A salary label may be rendered locally with the site's font for display in the dashboard. Salary images are not saved by the extension.

## Templates and optional exploration
The extension evaluates job descriptions, industry, company size, funding, salary and recruiter activity locally. Template choices applied to filters, search settings and notes are stored in extension localStorage. Remove notes individually with ×. Notes are not posted. The public community link opens GitHub in a new tab, where GitHub receives ordinary browser request information. Do not post personal data. City searches send city codes, keywords and job type to BOSS. Optional list exploration can trigger additional page requests to the three sites. Export saves a local JSON file containing job titles, companies, cities, platforms, scores and decisions. Delete exported files separately.

## Optional web dashboard connection in 1.7.11
An additional packaged content script matches https://onelastxuan.github.io/boss-intern-assistant/* and limits the connection to the project landing page and index.html. It announces the installed version there. Clicking the review button transfers the employment type, city, company tier, include and exclude terms, preferred companies and selected channels from the web page to the extension. These settings and the requesting tab/document identifiers are temporarily staged in browser session storage and consumed when opening the dashboard. The extension combines these filters with local exclusions and reads real listings in the same window. The website cannot authorize a batch. Review the recipients and give separate approval in the extension.
If you enable progress sharing in the extension, the originating BossIntern web page can see per-site counts, stage and broad stop categories for this dashboard. No job titles, employer names, resume text, credentials or message bodies are included in those progress messages. Uncheck sharing to stop future reports. Closing the web page ends display, not the application queue. Use the extension stop control to withdraw batch consent. The web page is hosted by GitHub Pages, which receives ordinary web request metadata such as IP addresses when visited. Web preferences and manual records are separate from extension storage. Web PDF analysis is not an extension permission or a resume upload to the extension.

## Search and approval in 1.7.11
Choosing the web search action opens selected sites in parallel and sends the search term (defaulting to the first inclusion term) via site URLs or search controls. BOSS also receives the first recognized city or nationwide setting and job type. Site requests may use existing login sessions. Results can be preselected, including employers with incomplete details under balanced filtering. Searching does not contact recruiters. The extension requires separate explicit approval in its own dashboard for each batch. Review recipients and the data disclosure before clicking the combined consent and start button. No additional browser permissions are requested.

 The optional GitHub Latest link opens the public GitHub release page for the personal edition. GitHub receives normal browser requests when visited.
The extension stores a local date and counter for up to 150 daily submission attempts across the three supported platforms per extension profile, resetting on the Beijing calendar day. The counter reserves attempts before submission and does not indicate success.
