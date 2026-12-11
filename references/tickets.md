# Support tickets: when to draft one, and what goes in it

Read this when something in Omnium itself looks broken, or the user wants a ticket or feature request drafted.

## When to offer a draft

Offer when all of these hold:

1. Omnium behaves against its own docs, Swagger, live catalogue or an earlier verified behaviour, an endpoint fails on Omnium's side (5xx, a response that contradicts the Swagger), the GUI misbehaves, or a setting has no effect.
2. It is not our own configuration or code. Reproduce it, compare with the docs, and rule out our settings, webhooks and data.
3. It is not a known issue. Check the release notes, the FAQ and the technical support category.

Then ask the user once per distinct issue: "Do you want me to draft a ticket for this?" Do not draft unasked and do not repeat the question for the same issue.

A missing capability that blocks a reasonable request is a feature request, not a bug. Offer that draft the same way.

## What the draft contains

Omnium's guides ask for the following, so a draft covers every item it can:

**Bug (help center article 47267220253201)**

- Subject: a specific one-line summary, naming any integration involved (payment provider, connector).
- Environment: Production, Dev or Test, and the tenant name or id.
- Relevant IDs: order, customer, cart or product ids.
- Time and date: when it started, whether it is ongoing (UTC timestamps from the API or the event log).
- Steps to reproduce: numbered, so someone else can follow them; how often it happens when it is intermittent.
- Expected vs actual.
- Business impact: how many users or orders, revenue loss, deadlines.
- What we have already tried.
- Screenshots or logs: request and response status lines, response bodies with secrets and personal data removed, event log excerpts. Name the evidence; the user attaches files.

**Feature request (help center article 47271796444305)**

- Description: the current gap or limitation.
- Use case: the real-world scenario in the user's workflow.
- Problem to be solved: what has to change and why, with a suggested solution and a note on where in the OMS it belongs.

## Where the draft goes

- In the help center form in a visible browser window (`openProfile({ headless: false })` from `scripts/session.mjs`, left open until the user closes it), filled in and left for the user to submit. Open the form in its own tab and bring it to the front: "Submit a request" (`/hc/en-us/requests/new`), or, when the request continues a closed ticket, that ticket's "create a follow-up" link (`/hc/en-us/requests/new?parent_id=<id>&ticket_form_id=<form>`), which prefills the subject, the description with a line referring to the parent, and the form's own fields. Fill the subject (`#request_subject`), the description (a rich-text editor: click `[contenteditable=true]`, go to the end and type with `keyboard.insertText`, Enter between paragraphs) and the form's custom fields (feature requests: Use Case and Problem to be Solved). Read the fields back and summarise the draft in the chat.
- Write it in the language of the user's earlier tickets on the same subject, otherwise in English, unless the user says otherwise.
- Save it to the session scratchpad only when the user asks for a file. Never write a ticket draft or the content of a ticket into a repo, a commit, a PR, memory or this skill.
- Claude never submits and never attaches files. The user reviews the form and clicks Submit.

## Reading existing tickets

Tickets and support cases need a login to the help center (the skill's browser profile may already hold a session). Read only: summarise in the chat, never copy ticket content anywhere else, and never click Submit, Reply, Comment, Follow, Vote, Close or upload. "Keep track of your support cases" (article 37708883920657) explains where the user's cases are listed.
