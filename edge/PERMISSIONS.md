# BossIntern 1.7.11 — Edge submission notes

## Single purpose
Assist users with reviewing and applying to selected jobs on BOSS Zhipin, Nowcoder and Shixiseng through user-authorized batch actions.

## Permission justification
**storage** saves local job IDs and outcome flags to prevent duplicate applications, including attempts with uncertain results. The dashboard also consults legacy completed IDs.

**Site access via static content scripts** reads recruitment cards to label listings and populate the local dashboard. After explicit per-batch authorization, scripts check matching details, activate the site's contact or application controls and check the result. BOSS uses a standard greeting. Nowcoder and Shixiseng may submit a site-hosted resume. The scripts operate on www.zhipin.com/web/geek/job*, www.nowcoder.com/jobs/*, www.shixiseng.com/interns* and www.shixiseng.com/intern/inn_* over HTTPS.

No separate host_permissions or optional_host_permissions are declared. Site access is still required. The extension uses packaged scripts and a local service worker for opening the dashboard. No remote executable code, native companion, email delivery, AI provider or external updater is included.

## Store description
Review marked listings in your browser, select jobs across three platforms and authorize a batch. BossIntern can automatically start recruiter conversations on BOSS Zhipin and submit on-site resumes on Nowcoder and Shixiseng. Stop pending actions from the dashboard. Each platform runs independently. Check the original website whenever a result is uncertain.

## Privacy review
Disclose website content, job page paths, activity, application records and communications. Explain indirect disclosure of profile and resume information including personal identifiers and location through site actions. The extension uses existing signed-in sessions without extracting passwords or cookies. Review the actual form definitions. Do not claim that no personal data leaves the browser. Developer certifications and the applicability of Microsoft policy 1.5.3 to these recipient-directed actions require separate confirmation.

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
