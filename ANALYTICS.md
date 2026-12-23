# Analytics

What geir.is measures, how, and how to read it. The aim is to see how well the
site holds attention, not how much traffic it gets.

## Architecture

| Part                                              | Where                                            |
| ------------------------------------------------- | ------------------------------------------------ |
| PostHog start-up, host filter, internal mark      | `instrumentation-client.ts`                      |
| Host and path rules                               | `src/lib/analytics/environment.ts`               |
| Event names and property types                    | `src/lib/analytics/events.ts`                    |
| `data-track*` attributes, section and article ids | `src/lib/analytics/attributes.ts`                |
| Project ids                                       | `projectId` in `src/lib/content/home.ts`         |
| Link clicks                                       | `src/lib/analytics/link-clicks.ts`               |
| Exposure, scroll depth, active time               | `src/lib/analytics/page-visit.ts`                |
| The one client component                          | `src/app/components/shell/analytics-tracker.tsx` |

Server components put `data-track*` attributes in the markup. One client
component in the root layout reads them, so tracked links and sections stay
server-rendered. PostHog is reached through `/ingest` on the site's own domain.

Vercel Web Analytics and Speed Insights run beside PostHog and get no custom
events.

### Automatic PostHog events

These are left to PostHog. Do not capture them by hand:

- `$pageview`, on load and on App Router navigation, and `$pageleave`
- `$autocapture`, `$rageclick`, `$web_vitals`, `$exception`
- session replay and heatmaps, which the PostHog project settings control

## Custom events

Sent from `geir.is` and `www.geir.is` only.

| Event                   | Trigger                                                                 | Properties                                                         |
| ----------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `section_viewed`        | A home page section, or the footer on any page, had meaningful exposure | `section_id`, `section_name`, `section_index`                      |
| `project_viewed`        | A row in Selected projects had meaningful exposure                      | `project_id`, `project_name`                                       |
| `project_clicked`       | A click on the link in a project row                                    | `project_id`, `project_name`, `interaction_type` (`external_site`) |
| `article_viewed`        | The body of a note had meaningful exposure                              | `article_slug`, `article_title`                                    |
| `scroll_depth_reached`  | The page is scrolled to 25, 50, 75 or 90%                               | `depth`, `pathname`                                                |
| `engagement_milestone`  | 15, 30, 60, 120 or 300 seconds of active time                           | `active_seconds`, `pathname`                                       |
| `cv_downloaded`         | A click on a link to the CV                                             | `source_section`, `file_name`                                      |
| `contact_clicked`       | A click on the site's email address                                     | `contact_method` (`email`), `source_section`                       |
| `social_clicked`        | A click on one of the profiles in `siteConfig.social`                   | `platform` (`linkedin`, `github`, `x`, `are.na`), `source_section` |
| `outbound_link_clicked` | A click on any other external link                                      | `destination_domain`, `source_section`                             |
| `error_retry_clicked`   | The retry button on the error page                                      | none                                                               |

- **Section ids, in order:** `introduction`, `selected-projects`,
  `portfolio-carousel`, `how-i-work`, `experience`, `awards`, `contact-footer`.
- **`source_section`** is a section id, or `availability`, `about-page`,
  `contact-page`, `privacy-page` or `article`. A link outside all of these says
  `page`.
- **Professional intent** is `cv_downloaded`, `contact_clicked`, or
  `social_clicked` where `platform` is `linkedin`.
- A click is only a click. `contact_clicked` does not mean an email was sent,
  and `cv_downloaded` does not mean the file was saved: the PDF opens in the
  browser.

### Not tracked, on purpose

- **Reel playback.** The site has no reel. The carousel's videos are muted,
  play by themselves and are decoration.
- **Single carousel cards.** The media carries no project name, so a card could
  only report a file id.
- **`client` and `category` on projects.** The project name is the client, and
  the content has no categories.
- **In-site links.** The next `$pageview` covers them.

## Definitions

**Meaningful exposure:** at least half of the element is in the viewport, or it
covers at least half of the viewport's height, for 1.5 seconds without a break.
The second rule is for sections taller than the screen. An element that the
scroll reveal has not faded in yet does not count, and hiding the tab starts the
1.5 seconds again.

**Active time:** the tab is visible, and the last input was no more than 30
seconds ago. Input is pointer movement, a press, the wheel, a touch drag or a
key. Loading the page and returning to the tab also start a 30-second period, so
someone who reads without touching anything is counted. Video never counts.

**First input:** exposure, scroll depth and active time are held back until the
visitor's first input on the page, then sent. A reader loses nothing by this. A
page that a script opens and leaves alone sends only PostHog's own events.

## Deduplication

- Exposure, scroll depth and milestones fire once per page visit. A visit starts
  with a page load or an App Router navigation, as a `$pageview` does. Going back
  to a page is a new visit.
- A link sends one custom event, the first that fits: email, CV, profile,
  project, other. The second click of a double click is ignored.
- PostHog's `$autocapture` records the same clicks. Do not add it to the custom
  events in one insight.

## Which traffic is captured

PostHog starts only on the hosts in `environment.ts`, which come from
`siteConfig.domain` and `subsites`. Localhost, LAN addresses and Vercel previews
are not on the list, so they send nothing.

| Where                            | Automatic events | Custom events    |
| -------------------------------- | ---------------- | ---------------- |
| `www.geir.is`                    | yes              | yes              |
| `www.geir.is/localhost/*`        | yes              | link clicks only |
| Package pages on `*.geir.studio` | yes              | no               |
| Anything else                    | no               | no               |

The experiments keep their pageviews because visitors do reach them from the
footer. They send no exposure, scroll or active-time events, so they do not count
as portfolio reading.

### Bots

PostHog drops known bot user agents and browsers under automation
(`navigator.webdriver`). `opt_out_useragent_filter` must stay off. The site adds
no bot rules of its own: screen size, time zone and VPN use say nothing certain
about a visitor. To find people, look for `engagement_milestone`.

## Leaving out your own visits

Do this once in every browser, on every device, and once per site:

1. Open `https://www.geir.is/?internal=1`.
2. Check that `?internal=1` disappears from the address bar. The browser is now
   marked.

Repeat with `https://skiptingar.geir.studio/?internal=1` and
`https://settle-rag.geir.studio/?internal=1` if you use those pages.

To undo it, open the same address with `?internal=0`. The browser then starts as
a new visitor, and its earlier visits stay marked.

The mark sets PostHog's own `$internal_or_test_user` person property, which the
project's **Filter out internal and test users** setting reads, and adds
`is_internal: true` to every event. The filter works only in insights where it
is switched on.

Mark the browser again after clearing site data, in a private window, and in
Safari after a week without a visit, because Safari deletes this kind of storage.

## Checking events in PostHog

1. Open the site in a marked browser.
2. In PostHog, open **Activity** and filter on `is_internal` = `true`.
3. Read the introduction for a few seconds, then scroll slowly. Expect
   `section_viewed`, `project_viewed` and `scroll_depth_reached`, then
   `engagement_milestone` after 15 seconds.
4. Click the CV, email and LinkedIn links. Expect one custom event for each.
5. Turn on the internal filter in an insight. These events must disappear.

An ad blocker can stop the events. A browser under automation sends none.

## Known limitations

- Input before the page has hydrated is not seen. The next input counts.
- Checks run once a second, so the last second of a visit can be lost.
- An open tab that nobody is looking at counts for up to 30 seconds after the
  last input.
- Scroll depth is the position at each check. A flick to the bottom reaches 90%;
  use `section_viewed` to see what was read. Pages under 1.5 screens tall send no
  scroll depth.
- Copying the email address, "copy link", and opening `/cv.pdf` or `/cv` directly
  are not seen.
- Returning visitors depend on browser storage. A second device or cleared
  storage is a new visitor.
- A script that sends real input looks like a person.
- The internal mark does not reach Vercel Web Analytics.
- The package pages mask all text in session replay, because they show what a
  visitor types.

## Older events

| Old event                                                | Now                       |
| -------------------------------------------------------- | ------------------------- |
| `contact_link_clicked`, `label` = the email address      | `contact_clicked`         |
| `contact_link_clicked`, `label` = `download cv`          | `cv_downloaded`           |
| `contact_link_clicked`, `label` = `linkedin` or `github` | `social_clicked`          |
| `contact_link_clicked`, `label` = `/ localhost`          | none; see the `$pageview` |
| `blog_post_viewed`                                       | `article_viewed`          |

`location` was `intro` or `footer`; it is now `source_section` = `availability`
or `contact-footer`. `blog_post_viewed` fired on load, so its counts are higher
than those of `article_viewed`. To read across the change, put both events in one
insight.

## PostHog settings to check

These live in PostHog, not in this repository:

1. **Old insights.** Add `article_viewed` to "Blog posts viewed" and "Content
   engagement funnel", which use `blog_post_viewed`. The funnel's second step,
   `related_article_clicked`, is an event the site does not send.
2. **Internal filter.** Under **Filter out internal and test users**, turn it on
   for new and existing insights.
3. **Older preview traffic.** Add `$host` does not contain `vercel.app` to the
   same filter. New preview visits are no longer captured; old ones remain.
4. **Canvas in session replay.** Consider turning canvas recording off. The home
   page draws a canvas, and recording it costs the visitor's browser work.

## Recommended dashboard

Give every insight the internal filter and `$host` = `www.geir.is`.

| Insight            | Type              | Setup                                                                                                                                                       |
| ------------------ | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| External visitors  | Trends            | Unique users of `$pageview`, beside unique users of `engagement_milestone` where `active_seconds` = 15                                                      |
| Active engagement  | Trends, bars      | Unique users of `engagement_milestone`, broken down by `active_seconds`                                                                                     |
| Section reach      | Trends, bars      | Unique users of `section_viewed` where `$pathname` = `/`, broken down by `section_name`                                                                     |
| Project engagement | Trends, table     | Unique users of `project_viewed` and `project_clicked`, broken down by `project_name`                                                                       |
| CV downloads       | Trends            | Unique users of `cv_downloaded`, broken down by `source_section`                                                                                            |
| Contact intent     | Trends            | Unique users of `contact_clicked`, and of `social_clicked` where `platform` = `linkedin`                                                                    |
| Returning visitors | Retention, weekly | First `$pageview`, then `engagement_milestone` where `active_seconds` = 15                                                                                  |
| Country and source | Trends, table     | Unique users of `engagement_milestone` where `active_seconds` = 30, broken down by `$geoip_country_name`; a second one by `$session_entry_referring_domain` |

Visitor numbers are small, so read counts over 30 or 90 days rather than daily
rates.
