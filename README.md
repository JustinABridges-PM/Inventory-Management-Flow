Trio TCG Inventory Tracker v2

In v2, every quantity change is entered once, in a transaction log. The product list calculates its quantities from that log. The dashboard reports value at both cost and listing price, and its totals tie out across every series.

## How Trio works

Trio TCG is collectors who sell. We sell directly to collectors and players, not to middlemen.

Our core games are Pokémon, One Piece, Yu-Gi-Oh! and Riftbound. Pokémon is the largest share of sales, followed by One Piece. Other games are not a focus.

What we're known for at shows:

| Game | What we bring |
| --- | --- |
| Pokémon | Pre-Sword & Shield (vintage and older) |
| One Piece | SPs, Manga rares, and sealed |
| Yu-Gi-Oh! | Some modern, but mainly older PSA slabs and singles |
| Riftbound | Overnumbered cards (new game) |
| Naruto | To be decided |

Stock comes from distributors, friends, stores we buy from (such as MVP and YouWannaSmash), and buying at shows. Money matters, but we're in it because we love the games, and having our hands in several of them is part of who we are.

## Overview

### Problem

The current workbook (Inventory\_Tracker\_3.xlsx) tracks about $224K of inventory: $117.5K active sealed, $36.4K iced sealed, $17.4K graded and $52.5K singles. It works as a record, but it can't be trusted as a system:

- **Quantities are entered twice.** Each sale or buy goes into a log and is then typed into the product list again. 1,062 of 1,070 log rows are marked confirmed, but nothing checks that the product list actually matches the log.
- **Labels are free text.** The log has about 18 spellings of transaction types and 45 of sales channels. Sales by channel can't be reported.
- **Value is listing price only.** Only 39 of 437 SKUs have an average cost, and there's no market price history, so what we paid and what we could make over time are both unknown.
- **Totals don't tie out.** The by-series breakdown adds up to $191,161, which is $32,700 short of the $223,861 total.

### Goals

1. Automate the routine work (pricing intake, show close-out, snapshots) so the sheet stays current with minimal typing.
2. One way in. Every quantity change for sealed product and slabs is entered once, as a log row.
3. Every column that holds a category uses a dropdown from one shared list.
4. Record cost going forward from distributor invoices and deal entries; no backfill of older stock. Track what items are worth over time, so potential profit is visible where cost is known.
5. Every dashboard total ties out to its source sheets, across every series and inventory type.
6. Reporting focuses on the core games (Pokémon, Yu-Gi-Oh!, One Piece, Riftbound, and Naruto once it releases) and tracks how much phase-out stock is left to sell. Adding a new game stays a one-row change.
7. The show list and the after-event entry routine keep working, with less manual filtering, including start/end counts, the money count, and an offline price lookup for helpers.

### Non-goals

- Live API sync with Shopify or TCGplayer. Listings stay manual for v2.
- A POS at shows. Revisit after v2. (The platform is Google Sheets with an Apps Script web app; see D-001 and D-038.)
- Tracking raw singles card by card. Singles stay counted by section.
- A native phone app. The phone view is a web page (D-043).

### Users

Justin (JB) and Zach (ZB) enter transactions on a laptop after each event, covering both in-person and online sales. Inventory can be held in two separate inventories, JB and ZB. Both partners read the dashboard. Show helpers use a separate lookup-only file and have no access to the main sheet.

### Success metrics

| Metric | Target |
| --- | --- |
| Log rows whose transaction and channel come from a list | 100% |
| SKUs where the product list quantity equals the quantity calculated from the log | 100% |
| New purchases with a cost | 100% |
| Gap between the by-series total and the grand total | $0 |
| Weekly price update captured, with a confidence level | Every week |

## How the workbook fits together

People enter data through the app's forms or a few input sheets: product intake, the two transaction logs, singles counts, the weekly price list, and show close-out. Everything else is calculated from them.

_Diagram: v2 workbook data flow · 4 input sheets, 2 calculated masters, 1 dashboard (see the Claude Doc version)._

Design rules for every sheet:

- **One home per fact.** Each value is typed in exactly one place. Anything that appears elsewhere is looked up.
- **Inputs and calculations look different.** Input column headers are blue. Calculated columns are grey and locked against typing.
- **Lists live in Refs.** Formulas never contain series names, prefixes or hard-coded dollar amounts.
- **Table references only.** Formulas refer to Google Sheets named tables and their columns, never whole columns (L:L) or fixed ranges.
- **Logs are append-only.** Rows are never deleted. A mistake is fixed with a Correction row.

## App design (v1)

v1 is an HTML web app served by Google Apps Script, with the Google Sheet as its database (D-001, D-038). Wireframe: [Trio TCG inventory app wireframe](https://claude.ai/artifact/6qQ8gXCDg6WhR9KsXi1isB)

**Access**

| Who | How they get in | What they can do |
| --- | --- | --- |
| JB, ZB | Google sign-in, approved accounts only | Everything |
| Show helpers | Shareable show list link (D-045) | Search, view, download; listing price and quantity only, never cost; no edits |

**Layout** (D-042)

```
Home: analytics graphs + advanced search
Sidebar
├─ Inventory Updates   → Singles · Graded · Sealed
├─ Inventory View      → Singles · Graded · Sealed
├─ Show Info           → View show list (quick button) · Show transaction logs · Label generation (later)
├─ Additional Analytics
└─ Document Quick Links (placeholder, D-047)
```

**Screens**

| Screen | Purpose | Phone layout (D-043) | Wireframe |
| --- | --- | --- | --- |
| Home | Value tiles, value over time, units sold by month and channel, needs-attention list, recent activity, search | Usable | Drawn |
| Inventory View: Sealed / Graded / Singles | Condensed tables with filters, export | Usable | Sealed drawn |
| Inventory Updates: Sealed / Graded / Singles | One line per update, missing fields highlighted, + adds a line (D-046) | Desktop-first | Sealed drawn |
| Show list | Search by name, cert or last 5 of a UPC; Sealed and Slabs tabs; Download for offline use (D-044) | Designed for phone | Drawn |
| Show transaction logs, Additional analytics | To be designed | Desktop-first | Not yet |

**Look:** neutral greys with Trio accents (Royal Blue #2B3EC0, Bright Green #3AC000, Lavender #8A8FD4) and the Trio logo; light/dark toggle; condensed tables; no product photos.

**Code:** the app's code is in `apps-script/`. Setup and update steps are in [SETUP.md](SETUP.md). First build: Home, Inventory View: Sealed and Inventory Updates: Sealed, saving to the database Sheet.

**Saving rules** (D-048): saves take turns, so two people saving at once don't overwrite each other. The current quantity is re-read before every save. Stock can't go below zero without a warning.

## Refs: shared lists

The Refs sheet holds every allowed value in the workbook. Each list is a Google Sheets named table, and each dropdown points at one of these tables. That way, adding a new series or channel takes one new row, not a formula edit.

| List | Used by | Values | Purpose | v2 change |
| --- | --- | --- | --- | --- |
| Series | Product list, logs, graded, singles, dashboard | Core: Pokemon, Yugioh, One Piece, Riftbound. Upcoming: Naruto. Phase-out: Accessories, Digimon, Dragonball, Gundam, Hololive, Magic, Misc, Union Arena, Weiss | Groups every item for reporting and sets its SKU prefix | Add a **SKU Prefix** column (TP, TM, TA…) so SKU Assignment needs no nested IF. Add a **Focus** column (Core, Upcoming, Phase-out) so the dashboard can split core games from sell-down stock. Adding a game = one new row. Accessories stays even though it isn't a card game; set its Focus to Core if supplies stay part of the business. |
| Status | Product list | In-Stock, Not Assigned, Iced Only, Sold Out | Shows at a glance whether a SKU can be sold | Adds Not Assigned (all stock is waiting on placement) and Iced Only |
| Grader | Graded, grading submissions | PSA, CGC, BGS, PCG | Grading company for a slab | No change |
| Transaction Type | Both logs | Sale, Purchase, Trade-In, Trade-Out, Opened, Found, Transfer, Correction, Opening Balance, Sent for Grading, Returned from Grading, Reholder Out, Reholder In | What happened to the stock | **New list.** Replaces the 18 free-text spellings. Each type has a **Direction** column (+1, −1, or ± for Correction) so the log can apply the sign itself. |
| Channel | Both logs (sales) | Show, Shopify, TCGplayer, In-Person, Private Sale, Pre-Order | Where it sold | **New list.** Online is Shopify and TCGplayer only (D-034). Show names and people move out into their own columns (see Sealed Transactions) |
| Source | Both logs (purchases and trade-ins) | Distributor, Store (MVP, YouWannaSmash, GradedGuard), Friend, In-Person (includes Facebook and other online deals) | Where it came from | **New list.** Stores you buy from move here out of Channel (D-025, D-030) |
| Event | Both logs | CCS, CAC, ATL CAC, ComCS | Which show a transaction happened at | **New list**, so sales can be reported by show |
| Location | Sealed log, product list | Show, Shopify, TCGP, NA (Not Assigned), Iced | The bucket a unit sits in | **New list.** NA holds units waiting on a placement decision. Iced holds units deliberately kept back. ICE JB and ICE ZB merge into one Iced bucket, since all inventory is held by Justin. |
| Product Type | Product list | Booster Box, Booster Box - Draft, ETB, Binder… | Type of sealed product | **New list.** Taken from the values in the Product column today |
| Era | Product list | Vintage, Modern, plus Pokémon eras (e.g. Scarlet & Violet) | Groups products by era | **New list.** Taken from the values in the Era column today |
| Grading Status | Grading submissions | Preparing, Sent, Received by grader, Graded, Shipped back, Returned | Where a submission stands | **New list** |
| Confidence | Weekly price list, product list, graded | High, Medium, Low | How sure the weekly price is | **New list.** Low-confidence prices come with source links for a manual check (D-007) |
| Counterparty | Both logs, pre-order sheet | Names from the people list | Who the buyer, seller or trade partner was | **New list.** Picked, not typed. Contact details stay on the pre-order sheet (D-030, D-031) |
| Owner | Singles counts, graded cards | JB, ZB | Whose inventory an item belongs to | **New list.** JB and ZB can hold separate inventories (D-014, D-039) |

Owner is tracked on singles and slabs. Sealed product is held by JB today; Owner can be added to the sealed log if that changes (D-014).

The Yes/No and TRUE/FALSE lists (D1:E2) only exist to support Update Confirmation. They can be removed when that column goes away.

## Sealed Product Library

The library has one row per sealed SKU, and Trio SKU is its key. In v2 people type only what describes or prices a product. Every quantity is calculated from Sealed Transactions, so it can't drift from the log.

Type key: **Input** = typed or picked from a dropdown. **Calc** = a formula, locked against typing. **Display** = a convenience formula.

| Col | Column | Type | Purpose | v2 logic |
| --- | --- | --- | --- | --- |
| A | Series | Input | Game or line; drives reporting, Focus (core vs phase-out) and the SKU prefix | Dropdown from Refs Series. Required. |
| B | Product | Input | Kind of sealed product | Dropdown from Refs Product Type |
| C | Item Description | Input | Name people search by | Required and must be unique. A helper check flags duplicates. |
| D | Era | Input | Groups products by era | Dropdown. Required for Pokémon, optional for others. |
| E | UPC | Input | Barcode, for matching scans and listings | Stored as text so leading zeros are kept |
| F | Trio SKU | Input (assigned) | Permanent key that every log row points to | Created once when the product is added (see SKU Assignment), then never changed. Must be unique. |
| G–K | Show, Shopify, RC, NA, TCGP | Calc (today: typed) | Units on each channel. NA = Not Assigned: units waiting on a placement decision (534 units, $80.8K at list today). Show = units packed for the next event; it feeds the Show List. | Sum of signed log quantity where SKU = this row and Location = that channel |
| L | QTY (Active) | Calc | Units available to sell, including Not Assigned | Sum of G through K. The dashboard reports NA as its own line so unplaced stock stays visible. |
| M–N | Iced (today ICE JB, ICE ZB) | Calc (today: typed) | Units deliberately held back from sale. Today 150 units across 20 SKUs ($36.4K) sit in ICE JB, and ICE ZB is empty. | One column: sum of signed log quantity where Location = Iced |
| O | QTY (Total) | Calc | Every unit on hand | Active + Iced. Fixes the drifted formula in rows 592–813. |
| P | Status | Calc | Whether the SKU can be sold | Total = 0 → Sold Out. Active = 0 and Total > 0 → Iced Only. Every active unit in NA → Not Assigned. Otherwise → In-Stock. |
| Q | Listing Price | Input | What we're asking per unit today | Required when the SKU is on a channel |
| — | Market Price (new) | Input | What the product is worth now (e.g. TCGplayer market). It's the basis for value over time. | Updated at least monthly for in-stock SKUs. Each monthly update is also saved to Price History (see dashboard). |
| — | Price Updated (new) | Input | Shows when a price may be out of date | Date Market Price was last checked. Flagged after 45 days. |
| R | Link | Display | Clickable shortcut to the TCGplayer page | Hyperlink to column T |
| S | Avg Cost | Calc (today: typed) | What one unit cost Trio | Weighted average of Unit Price across Purchase, Trade-In and Opening Balance log rows for this SKU. Replaces typed math like =(258.46+597.24)/3. |
| T | TCG Player Link | Input | Price reference URL | Optional. Comments with the source move into the URL. |
| U | Total Value | Calc | What everything on hand is worth today | Total × Market Price, falling back to Listing Price when there's no market price |
| V | Total Iced Value | Calc | Value held back | Iced × Market Price (fallback: Listing Price) |
| — | Cost Value (new) | Calc | Money tied up in this SKU | Total × Avg Cost |
| — | Potential Profit and Return % (new) | Calc | What we could make if everything sold at market, in dollars and as a return on cost | Potential Profit = Total Value − Cost Value. Return % = Potential Profit ÷ Cost Value. Blank when there's no cost. |
| — | Days Held (new) | Calc | How long money has been tied up; read with Return % to judge whether a hold is paying off | Today − the oldest purchase date still in stock (first in, first out) |
| — | Last Activity (new) | Calc | Spots slow-moving stock | Latest log date for this SKU |
| — | Units Sold 90d (new) | Calc | Sell-through, to guide reorders and price cuts | Sum of Sale quantities in the last 90 days |

**Row rule:** one SKU per row, with no blank rows inside the table. New rows come from the table's own formulas, so a row can't pick up a formula that has drifted.

## Sealed Transactions (today: Sealed Product Update)

This log becomes the only place sealed quantities change. Each row says what happened, where, how many units, and at what unit price. Rows are never edited or deleted: a mistake is fixed with a Correction row.

Rows are entered on a laptop after each event, for in-person and online sales alike. Date is the day the transaction happened, not the day it was entered.

| Col | Column | Type | Purpose | v2 logic |
| --- | --- | --- | --- | --- |
| A | Update Type | Removed | Today it tells whoever applies the row whether to create a library row (New/Add) or adjust one (Update) | Not needed once library quantities are calculated. New products get a SKU before their first log row. |
| B | Transaction | Input | What happened | Dropdown from Refs Transaction Type |
| C | Sales Channel | Input | Where it happened | Dropdown from Refs Channel. Show names and people move into Event and Counterparty. |
| — | Event (new) | Input | Which show | Dropdown from Refs Event. Required when Channel = Show. |
| — | Counterparty (new) | Input | Who the buyer, seller or trade partner was | Free text (e.g. Chris Sampson). Supports pre-orders and repeat-customer tracking. |
| D | Date | Input | When it happened | Must be on or before today. Today there are rows dated Nov 14–17, 2026. |
| E | Update Confirmation | Removed | Today it marks a row as manually applied to the library | Replaced by the Valid check below |
| K | Trio SKU | Input (key) | Links the row to a library product | Picked from library SKUs. Required. |
| F–J | Series, Product, Item Description, Era, UPC | Calc (today: typed) | Context for whoever reads the row | Looked up from the library by SKU, so the log can't disagree with the library |
| — | Location (new) | Input | Which bucket the units move in or out of | Dropdown from Refs Location. A Transfer is two rows: − from one location, + to the other. |
| L | QTY | Input | Number of units | Always typed as a positive number |
| — | Signed QTY (new) | Calc | Quantity the library adds up | QTY × the transaction type's Direction. For Correction, the person types the sign. |
| — | Unit Price (new) | Input | Sale price per unit, or cost per unit on a Purchase or Trade-In | Required for Sale, Purchase and Trade-In. Feeds Avg Cost and revenue. |
| — | Extended Amount (new) | Calc | Dollar value of the row | QTY × Unit Price |
| M | RTQ | Calc (today: typed on 30 rows) | Quantity check after this row | Running total of Signed QTY for this SKU up to and including this row. Below zero = data error. |
| — | Valid (new) | Calc | Catches bad rows as they're typed | Checks that the SKU exists, Location is set, Unit Price is present when required, Date isn't in the future, and RTQ isn't negative. Shows OK or the first problem found. |
| — | Entered By (new) | Input | Who to ask about a row | JB or ZB |

At cutover, one **Opening Balance** row per SKU and location loads today's library quantities. From then on, the log alone sets quantities.

## Graded Cards and Graded Transactions

Every slab is unique, so its cert number is its key. In v2, Graded Cards keeps every slab Trio has ever owned and never deletes rows. Its status comes from the last log entry for that cert, and the dashboard counts only the slabs that are in stock. Today, 163 "Delete" log rows mean slabs disappear from the list along with their history.

### Graded Cards (master)

| Col | Column | Type | Purpose | v2 logic |
| --- | --- | --- | --- | --- |
| B | Cert Number | Input (key) | Identifies the slab | Stored as text (keeps leading zeros such as 0019486363). Must be unique. |
| A | Card | Input | Card name | Required |
| E | Card Game | Input | Series, for reporting | Dropdown from Refs Series (today a separate list) |
| F, I | Set, Number | Input | Identifies the exact card | Number stored as text (keeps 006, OP09051) |
| G, H | Grader, Grade | Input | Slab grade | Dropdown from Refs Grader; Grade is a number 1–10 (half grades allowed) |
| C | Price | Input | Current market value; the basis for graded value | Required while in stock. Today 23 of 48 slabs are blank, so they count as $0. |
| — | Price Updated (new) | Input | Shows when a value may be out of date | Date the comp was last checked |
| J | Links | Input | Card Ladder sales-history URL used for comps | Optional |
| D | Price Charting Link | Display | Clickable shortcut to J | Hyperlink. Rename to Comps Link, since it points at Card Ladder. |
| K | Location | Input | Which partner holds the slab | Becomes **Owner**, picked from the Refs Owner list (JB, ZB). Today 46 slabs are coded J and 2 are coded Z. |
| — | Status (new) | Calc | Whether it's sellable | From the last log row for the cert: inbound (Purchase, Trade-In, Returned from Grading, Reholder In, Opening Balance) → In Stock; Reholder Out → At Grader; otherwise Sold or Traded |
| — | Cost Basis (new) | Calc | What Trio paid | Unit Price on the inbound log row for the cert |
| — | Acquired Date (new) | Calc | Age of the holding | Date on the inbound log row |
| — | Days Held (new) | Calc | Spots slabs that aren't moving | Today − Acquired Date, while in stock |
| — | Value Band (new) | Calc | Drives the dashboard's price-band counts | Looked up from a band table: under $100, $100–249, $250–499, $500–999, $1,000+ |

### Graded Transactions (today: Graded Card Sales)

| Col | Column | Type | Purpose | v2 logic |
| --- | --- | --- | --- | --- |
| A | Update Type | Removed | Today: Add/New/Delete instructions for the master | Status is calculated instead |
| B | Transaction | Input | What happened | Refs Transaction Type. Maps Traded-In, Bought, Purchased and so on onto one value each. |
| C | Sales Channel | Input | Where | Refs Channel, plus Event and Counterparty columns as in Sealed Transactions |
| D | Date | Input | When | Must be on or before today |
| E | Update Confirmation | Removed | Always TRUE today | Not needed |
| G | Cert Number | Input (key) | Which slab | Must exist in Graded Cards. A new slab is added there first. |
| F, H–L | Card, Card Game, Set, Grader, Grade, Number | Calc (today: typed) | Context | Looked up from Graded Cards by cert |
| — | Unit Price (new) | Input | Sale price, cost, or the value agreed in a trade | Required. Feeds Cost Basis and realized profit. |
| — | Realized Profit (new) | Calc | Profit per slab sold | On Sale and Trade-Out rows: Unit Price − the cert's Cost Basis |
| — | Valid (new) | Calc | Catches bad rows | Checks the cert exists, the date isn't in the future, and an outbound row follows an inbound one |

### Grading Submissions (new)

This tracks orders sent to a grader, from packing until the slabs come back. Most graded activity is a simple in or out, so this is a small table, not a second log. A reholder is logged in Graded Transactions as Reholder Out and later Reholder In for the same cert (or a new cert if the grader issues one), so the slab never drops out of the master.

| Column | Type | Purpose | v2 logic |
| --- | --- | --- | --- |
| Submission ID | Input (key) | Groups the cards in one order | Grader's order number, or TRIO-GR-### |
| Grader, Service Level | Input | Who is grading and at what tier | Grader from Refs; service level as text |
| Date Sent | Input | Starts the clock | Required |
| Cards | Input | Raw cards in the order | List of card names, or a count when it's a bulk order |
| Declared Value | Input | Insurance and fee basis | Sum declared on the form |
| Raw Cost | Input | What the raw cards cost Trio | Becomes part of each slab's cost basis |
| Fees + Shipping | Input | What grading cost | Split evenly across the cards on return and added to cost basis |
| Status | Input | Where the order stands | Dropdown from Refs Grading Status |
| Days Out | Calc | Shows orders that are taking too long | Today − Date Sent until Status = Returned |
| Date Returned | Input | Ends the clock | When this is filled in, each slab gets a Returned from Grading row in Graded Transactions with its new cert |

## Singles

Current Singles and Historical Singles become one long table, Singles Counts. It has one row per count date and section. The current view is just the latest count date, and history builds up on its own as new counts are added. Today there are paired JB and ZB columns. In v2 they become an Owner column (JB, ZB), so each singles inventory keeps its own continuous count (D-039).

| Col (today) | Column | Type | Purpose | v2 logic |
| --- | --- | --- | --- | --- |
| B1 (header) | Count Date | Input | When this section was counted | Required on every row; replaces the single Last Updated cell |
| JB / ZB column pair | Owner | Input | Whose singles inventory the count belongs to | Dropdown from Refs Owner (JB, ZB) |
| A | Era | Input | Vintage or Modern | Dropdown |
| B | Series | Input | Game | Dropdown from Refs Series. Naruto is added to Refs as Upcoming. |
| C | Section | Input | Binder or box group (WOTC Promo, Base Set, Alt / SP / ON…) | Kept on a Section list per series so names stay consistent between counts |
| D / G | # of Cards | Input | Count in the section | Whole number |
| E / H | Card Total Value | Input | Market value of the section | Required when # of Cards > 0 |
| F / I | Average Value | Calc | Value per card; shows when a section is top-heavy | Total Value ÷ # of Cards, or 0 when there are no cards. Today it's typed on 13 rows and missing in column I. |
| — | Change vs Last Count (new) | Calc | Shows what moved since the last count | This row's Total Value minus the same owner and section on the previous count date |

Historical Singles (the Aug 26, 2025 count) is loaded into this table with its own count date, so nothing is lost.

## SKU Assignment

A Trio SKU is a two-letter series prefix plus a six-digit number that runs across all series (TP000082, TM000030). It's assigned once and never reused or changed. Today the prefix comes from a nested IF that checks Accessories twice. It gives Riftbound, Gundam, Weiss, Hololive, Dragonball and Union Arena all the same TZ prefix, and the sheet has 4,999 rows of formulas filled in ahead of time.

| Col | Column | Type | Purpose | v2 logic |
| --- | --- | --- | --- | --- |
| A–C | Series, Product, Item Description | Removed | Copies of the library columns | The library row is the one record. These are no longer copied. |
| D | Prefix | Calc | Shows the game at a glance in any listing or log | Looked up from the Series row in Refs (new SKU Prefix column), e.g. Riftbound → TR, and Naruto gets an unused code (such as TK) before its first product arrives. Existing TZ SKUs keep their codes. |
| E | Suffix | Calc (today: typed) | Makes every SKU unique | Highest number already used + 1, across all prefixes |
| F | SKU | Calc → value | The permanent key | Prefix & Suffix, pasted as a value into library column F when the product is added, so re-sorting or editing can't change it |

In v2 this becomes a short New Product intake area. Fill in Series, Product and Description, copy the suggested SKU, and add the row to the library.

## Show List (downstream)

In v2 the show list opens from the "View show list" button in the app and is shared with helpers as a view-only link they open on their phones, with a Download option for use without signal (D-044, D-045). The printout stays as a backup.

The Show List is built from the library's Show column. Today it's made by filtering that column and copying the rows out. In v2 it's a sheet that updates itself, showing every SKU with Show > 0, so it can't fall out of step with the library.

| Column | Source | Purpose |
| --- | --- | --- |
| Event, Event Date | Typed once at the top | Header for the printout, and the Event value on the sales entered after the show |
| Series, Item Description, Trio SKU | Library | What's on the table, sorted by series then description |
| Listing Price | Library | Asking price at the booth |
| Market Price | Library | Floor for negotiating |
| Show QTY | Library | Units packed |
| Sold tally | Blank, filled in at the event | Marks for each sale, typed in as Sale rows (Channel = Show, Event = this show) on the laptop afterwards |

After the event, unsold units either stay in Show for the next event or go back with a Transfer pair (Show → Shopify, NA, and so on).

Other downstream users of this workbook should be listed here, so v2 doesn't break them.

## Inventory Totals (dashboard)

The dashboard answers four questions: what we hold, what it cost, what sold, and whether the data can be trusted. Every figure is calculated from the library, the graded master, singles counts or the logs, and the by-series total must equal the grand total.

### Metrics

| Metric | Question it answers | v2 logic | Change from today |
| --- | --- | --- | --- |
| Listed value | What's out for sale on a channel? | Show + Shopify + RC + TCGP units × Market Price | Splits NA out of Active |
| Not Assigned value | What's waiting on a placement decision, and for how long? | NA units × Market Price, plus average days in NA | New line. Today $80.8K at list. |
| Iced value | What's deliberately held back? | Iced units × Market Price | One bucket instead of JB / ZB |
| Graded value | What are the slabs worth? | Sum of Price for in-stock slabs | Renamed from PSA Inventory (BGS is included too); every slab has a price |
| Singles value | What are raw singles worth? | Sum of Total Value on the latest count date | Single owner |
| Total market value | What is everything worth today? | The five lines above | Market price instead of listing price |
| Cost basis (new) | What did we pay for what we hold? | Sealed Cost Value + slab Cost Basis + singles cost, where known | New |
| Potential profit (new) | What could we make if everything sold at market? | Total market value − cost basis, for items with a cost; plus coverage % (share of value that has a cost) | New |
| Value by game | Where is the value concentrated? | Sealed + graded + singles per series in Refs, grouped Core / Upcoming / Phase-out, plus a check cell that must be $0 | Fixes the $32,700 gap; adds the Focus grouping |
| Phase-out sell-down (new) | How much non-core stock is left to clear? | Market value and units in Phase-out series, month over month | New |
| Show List summary (new) | What's packed for the next event? | Show units and their value at Listing Price | Replaces Show Inventory |
| Grading pipeline (new) | What's out at a grader? | Open submissions: cards, declared value, days out | New |
| Graded by value band | How is the slab book spread? | Count and value per band | Adds value |
| Sales, last 30 days (new) | Which channels and shows earn? | Units and revenue from Sale rows, by Channel and Event | New |
| Realized profit, month to date (new) | Did we make money? | Sealed: (Unit Price − Avg Cost) × QTY on Sale rows; slabs: Realized Profit | New |
| Aged stock (new) | What isn't moving? | SKUs and slabs with no activity for 90+ days, and their value | New |
| Data health (new) | Can we trust the numbers? | Log rows where Valid isn't OK; SKUs where the library check isn't 0; prices older than 45 days | New |

### Value history

_Diagram: Inventory_Tracker_3.xlsx, Inventory Totals L1:Q11 · 10 snapshots, Oct 30, 2025 to Sep 13, 2026 (see the Claude Doc version)._

Sealed and graded value went from $219.7K to $231.3K over the period. The rest of the jump to $293.5K is singles, counted for the first time on Sep 13. In v2, two tables get new rows on the 1st of each month. Value History gets total market value, cost basis and potential profit, pasted as values, plus a Note column for changes like this one. Price History gets one row per in-stock SKU and slab (date, SKU or cert, Market Price), so it can show which products gained value while held. That answers what we paid against what we could make over time.

## Known issues in the current file

These are the problems found in Inventory\_Tracker\_3.xlsx, listed by impact. Items 1–4 change totals today and should be fixed before any v2 work.

| # | Issue | Where | Impact | Fix |
| --- | --- | --- | --- | --- |
| 1 | Some product rows sum Shopify through QTY (Active) for their total, which counts active stock twice, and base Status on Active only | Sealed Product Library, rows 592–813 (col O and P) | Blank today. The first product added in that range will be overstated. | Re-apply the table formulas to the whole column |
| 2 | The by-series breakdown skips Weiss, Dragonball, Misc and Union Arena, and adds singles only to Pokémon | Inventory Totals, B11:B19 | Series total is $191,161 against a $223,861 grand total | Read the series list from Refs and add sealed + graded + singles for every series |
| 3 | 23 of 48 slabs have no price | Graded Cards, col C | Graded value ($17,440) is understated; those slabs fall outside every price band | Make Price required while a slab is in stock |
| 4 | The singles total adds only the JB value column | Inventory Totals B5, Current Singles col E vs col H | ZB singles are $0 today, so nothing is missed yet, but any ZB count would be left out | Singles Counts table with an Owner column |
| 5 | Transaction and channel values are free text | Both update logs, cols B–C | 18 transaction spellings and about 45 channels; reports by channel or show can't be trusted | Refs dropdowns plus a one-time mapping of old values |
| 6 | Avg Cost is mostly empty, and some cells contain typed math | Sealed Product Library, col S | 39 of 437 SKUs have a cost; no margin view | Calculate from Unit Price on Purchase and Trade-In rows |
| 7 | Rows dated in the future | Sealed Product Update, Nov 14–17, 2026 | Activity lands in the wrong period | Validation: Date on or before today |
| 8 | Dropdown rules whose source is 0 | Most input columns on 5 sheets | The dropdowns show nothing, so any value is accepted | Remove them and point each dropdown at its Refs list |
| 9 | SKU prefix logic checks Accessories twice and sends six series to TZ | SKU Assignment, col D | SKUs don't show the game for Riftbound, Gundam, etc. | Prefix column in Refs |
| 10 | Value history is typed in by hand and stopped on Sep 13, 2026; singles only included from that date | Inventory Totals, L:Q | The trend jumps by $62K in Sep 2026 because singles were added, not because value grew | Monthly snapshot rule and a note marking the change |
| 11 | Formulas reference whole columns (L:L, C:C) | Inventory Totals | Slower recalculation; headers and notes can be counted by mistake | Structured table references |
| 12 | The lowest graded band uses ">1", so a $1 slab is left out | Inventory Totals H2 | Small | Value Band lookup |
| 13 | The Charts sheet is empty | Charts | Clutter | Remove it, or use it for the v2 charts |

## Rollout

_To be rewritten as the build plan for the Apps Script app (D-038). The text below is from the earlier Excel plan._

v2 is built in a copy of the master file. The current file stays live until the two agree for two weeks.

1. **Fix what changes totals.** Known issues 1–4 go in the current file now.
2. **Build Refs.** Create the lists, plus a mapping table from every old transaction and channel spelling to its new value. Apply it to both logs.
3. **Extend the logs.** Add Location, Unit Price, Signed QTY, Event, Counterparty, RTQ and Valid. Look up the descriptive columns from the SKU or cert.
4. **Load opening balances.** Add one Opening Balance row per SKU and location, and one per in-stock slab, as of the cutover date.
5. **Switch the library to calculated quantities.** Run a Check column (log quantity minus typed quantity) in parallel until every SKU shows 0.
6. **Backfill cost.** Enter the unit cost on Purchase rows, oldest first, starting with in-stock SKUs and slabs.
7. **Turn on the dashboard and the monthly snapshot.** Retire Update Confirmation, Update Type, Historical Singles and the Charts sheet.

## Optimization routes

_Superseded by D-038: the platform is Google Sheets with an Apps Script web app. Kept for history._

v2 stays in Excel. These are the next routes, roughly in order. The first four work inside Excel and Microsoft 365; the last two replace the workbook.

| Route | What it fixes | Effort | Stays in Excel |
| --- | --- | --- | --- |
| Show List built with FILTER | No more manual filter-and-copy before each event | Low | Yes |
| Monthly snapshot by script (Office Scripts or Power Automate) | Value History and Price History captured on the 1st without anyone remembering | Low–medium | Yes |
| Import online orders with Power Query (Shopify and TCGplayer order exports) | Online sales come in as Sale rows in bulk instead of being typed one by one | Medium | Yes |
| Entry form for log rows (e.g. Microsoft Forms into the log table) | Faster after-event entry; dropdowns enforced; works away from the laptop | Medium | Yes |
| Shopify as the inventory record, with POS at shows | Counts update at the moment of sale; no after-event entry for Shopify-run sales | High | No |
| A small database app (e.g. Airtable or custom) | Real links between SKUs, certs and logs; history and multi-user entry built in | High | No |

Signs it's time to leave Excel: the logs get slow to recalculate, after-event entry takes more than an hour, or listings need to update live across channels.

## Decision Log

Every decision about this workbook is recorded here, with the question asked and the reasoning, so either partner can read later why it works the way it does. Show money count decisions (D-018, D-022, D-026) are in the Appendix.

| ID | Date | Question | Answer | Why | Status |
| --- | --- | --- | --- | --- | --- |
| D-001 | Nov 13, 2026 | Which platform should the tracker run on? | Google Sheets. The main goal is automation, and Sheets is the free option where it's easiest (Forms, timed scripts, shared editing). Anything used at a show must still work offline (D-024). | Two partners, no budget for paid tools | Decided Nov 14, 2026 |
| D-002 | Nov 13, 2026 | What does "sustainable" mean? | Easy to use: pick from lists, type as little as possible | Most bad data today comes from free-text entry | Decided |
| D-003 | Nov 13, 2026 | Is this an investment tracker or a business tool? | A business tool, focused on turnover and margin | Repeat buys of the same SKU made a one-time average cost unreliable | Decided |
| D-004 | Nov 13, 2026 | Why track sales channels and shows? | To plan where to sell each product line, not just to count stock | e.g. One Piece sells much better in person than online; the transactions showed it | Decided |
| D-005 | Nov 13, 2026 | How often are prices updated? | Weekly, with AI help | Prices move weekly | Decided; method open |
| D-006 | Nov 13, 2026 | Where do prices come from? | Sealed: TCGplayer first, eBay second. Singles: TCGplayer. Older singles: eBay, using current listings and last sold. Slabs: Card Ladder (paid premium), with eBay as backup when unsure. | Each source is the most reliable for that kind of item | Decided |
| D-007 | Nov 13, 2026 | When sources disagree, which price wins? | Not defined yet. Today the AI picks without explaining. Example: eBay last 5 sold averaged $2,100 (sales over a week old); TCGplayer last 5 sold averaged $2,300 (last 2 days); the AI chose $2,300. Requirements so far: every price carries a confidence level; low-confidence prices come with source links for a quick manual check; TCGplayer is read as the lowest Gold Star seller listing plus last sold; listings in another language, or loose packs sold as a "box" (e.g. 36 packs), are excluded. | A price rule nobody can see can't be checked or repeated | Open; waiting on how a friend set up his Cowork pricing |
| D-008 | Nov 13, 2026 | What gets priced each week? | Everything in stock. Singles are also priced before shows. | Prices move weekly across the whole inventory | Decided |
| D-009 | Nov 13, 2026 | How is the rolling inventory snapshot taken? | Manually today | Tracks total value over time | Decided for now; automation open |
| D-010 | Earlier draft | What does the NA location mean? | Not Assigned: units waiting on a placement decision. It counts as active stock and is shown separately on the dashboard. | Carried over from the earlier Decisions table | Decided |
| D-011 | Earlier draft | How is inventory valued? | Track what we paid (Avg Cost, Cost Basis) and what it's worth over time (Market Price and Price History). Listing Price stays the asking price. | Carried over from the earlier Decisions table | Decided |
| D-012 | Earlier draft | When and how are transactions entered? | After each event, on a laptop, for in-person and online sales alike | Carried over from the earlier Decisions table | Decided |
| D-013 | Earlier draft | Where does the Show List come from? | Built from the Show column; it becomes a self-updating sheet in v2 | Carried over from the earlier Decisions table | Decided |
| D-014 | Dec 11, 2026 | Who holds stock, and is Iced split by owner? | There can be two separate inventories, JB and ZB. Today JB holds most of it; ZB holds singles and some slabs. Owner is tracked on singles and slabs. ICE JB and ICE ZB merge into one Iced bucket. | The README focuses on inventory, so only who holds what is recorded here | Decided (updated from the earlier draft) |
| D-015 | Earlier draft | Which games are the focus? | Core: Pokémon, Yu-Gi-Oh!, One Piece, Riftbound. Upcoming: Naruto (2027). Everything else is phase-out. A new game is still a one-row add. | Carried over from the earlier Decisions table | Decided |
| D-016 | Earlier draft | How are grading and reholders tracked? | Reholders logged as Reholder Out / In. Submissions tracked in Grading Submissions. | Carried over from the earlier Decisions table | Decided |
| D-017 | Earlier draft | Does v2 stay in Excel? | v2 stays in Excel; routes beyond it are listed under Optimization routes | Carried over from the earlier Decisions table | Superseded by D-001 |
| D-019 | Nov 13, 2026 | Does the inventory sheet need each item's sale price or cost? | No. Cost is tracked in a separate tax file. What sold well is measured by inventory movement (units in and out), not by sale price. | Without a POS, per-item sale prices would be guesses; assumptions must stay realistic | Decided; cost handling in D-025 |
| D-020 | Nov 13, 2026 | How is a show's sales goal set? | Total value brought to the show, by series; the goal is to sell at least 30% of it | Gives a realistic target before the show | Decided |
| D-021 | Nov 13, 2026 | How is the show list run today? | Wiped and rebuilt each show. Money: recount the change. Sealed: pulled from the master where sealed value > 0, with start and end counts. PSA: every slab Justin holds; FALSE after the show = gone, then updated in the master. Singles: counted only at the end; the start is assumed equal to the last count. New items (bought or traded in) are entered in the master after the show. | Current process, recorded as the baseline for v2 | Decided; open to automating |
| D-023 | Nov 13, 2026 | How do helpers look up prices at a show? | A search box in the Sheets show list: enter a slab's cert number or a sealed item's UPC and see the item, price and quantity. It must work offline. The printed list stays as a backup. A POS would still make show tracking much easier. | The printed list works but is slow and goes stale | Decided Nov 14, 2026; test offline before first show |
| D-024 | Nov 13, 2026 | Should shows move to Shopify POS? | Not now. Focus on the sheet. Shopify stays an option if it can fit the flow with clear instructions. Anything used at a show must work with poor or no wifi. | Sheets fits the other workflows today; the hard part of Shopify is the flow and instructions; show wifi is usually poor | Decided for v2; revisit later |
| D-025 | Nov 13, 2026 | Should the sheet track average cost? | Yes, going forward only. Distributor buys carry unit cost from the invoice; in-person buys carry the price or trade % from the deal template. Facebook and other online deals are logged as In-Person. No backfill for stock already held; it shows no cost and drops out of margin views as it sells. | Cost lives in the tax file today (D-019); a cost nobody maintains is worse than none. Replaces D-011's cost part. | Decided |
| D-027 | Nov 13, 2026 | Would a fixed message template for show deals work? | Yes, if there is a template. It must handle trades done at a % of value, and the same entry should be enough to fill the update logs. | One entry, two uses: no retyping between the chat and the logs | Decided; template to draft |
| D-028 | Nov 13, 2026 | Are singles sales tracked? | No. Singles are counted by section, not by card, so a sale can't be tied to a card. Paid card-barcode apps are not used. | Singles deals are ambiguous, and logging them against sections or the final count may not make sense when cards sold at the show | Decided; method in D-029 |
| D-029 | Nov 13, 2026 | How are singles read after a show? | By net change per section, like the money count. Count up = bought more than sold; count down = sold more and didn't replenish. Average value up = better cards on hand; down = cheaper cards. Target for non-modern sections: about 10 cards each, so there's always stock. | Shows who the audience is and what's left. Cheaper cards either move fast or miss the target buyer. | Decided |
| D-030 | Nov 13, 2026 | How are the people and stores we buy from recorded? | Purchases note In-Person plus the person's name, or the store (e.g. MVP, YouWannaSmash). A separate sheet holds pre-orders and frequent buyers with their info. | Know where good buys and repeat customers come from | Decided; how the sheets connect is open |
| D-031 | Nov 14, 2026 | How are pre-orders and frequent buyers tracked? | A separate sheet: a people list (name, address) and a pre-order list (item, qty, buyer, paid yes/no, total) | Keeps customer details apart from inventory | Current process; link to the logs open |
| D-032 | Nov 14, 2026 | How do pre-orders flow through inventory? | Receive the full quantity (e.g. 20), then take out the pre-ordered units right away (e.g. 5). The pre-order list tracks Paid and Shipped for each buyer, and nothing ships until it's paid. A cancelled pre-order is deleted from the list and the item comes in as normal inventory. A cancel form is fine if there is one, but keep it simple. | Available stock is right as soon as the product lands; the pre-order list is the check that each unit was paid for and shipped | Decided |
| D-033 | Nov 14, 2026 | How do we decide what to buy? | On margin: buy when it's a good deal. Outside the main card games, margin is the priority. | The main games are bought for what we want to be known for; everything else has to earn its place | Decided |
| D-034 | Nov 14, 2026 | What goes online, and where? | Online channels today are Shopify and TCGplayer only. They carry slow movers we want to put on sale, and items that have already made our margin and that we want to move. | Shows are the main channel; online clears stock | Decided |
| D-035 | Nov 14, 2026 | When does cost matter in a buying decision? | When buying from distributors, especially when offered deals. In person, buying is driven by opportunity and by whether the item fits the selection we want to be known for. | Distributor deals are judged on margin; show buys are judged on fit | Decided |
| D-036 | Nov 14, 2026 | What do show helpers get access to? | A separate lookup-only file: the show list plus the search box. No access to the main sheet. | Helpers shouldn't be able to edit the main sheet or see costs; a small file also loads better offline | Decided |
| D-037 | Dec 11, 2026 | Which copy of the PRD is the master? | The GitHub README (Inventory-Management-Flow) is the master. Changes are pushed to it whenever Justin asks. The Claude Doc may fall behind and isn't kept in sync. | The README is where the project lives and is versioned with the code; keeping two copies in sync isn't worth the effort | Decided |
| D-038 | Dec 11, 2026 | What should the app be built on? | A Google Apps Script web app on top of the Google Sheet. The sheet stays the database; the code lives in this repo and is pushed to Apps Script. Opened in a browser on any computer with a Google sign-in. Shows still use the offline lookup file and paper counts; close-out happens in the app afterward. | Free with any Google account, enough capacity for two users, and the data stays a normal sheet if the app breaks. Hosted options (e.g. Vercel + Supabase) block commercial use or pause on their free tiers and would likely cost $20-45/month. | Decided |
| D-039 | Dec 11, 2026 | How are singles managed? | Differently from regular inventory: an overall health tracker, not item tracking. Keep today's section grouping, with a continuous count for each of the two singles inventories (JB and ZB). The singles update works like the inventory update and shows which sections to buy for to keep in stock. No per-card or show tags. | Singles are about keeping each section stocked (about 10 cards for non-modern, D-029), not tracking each card | Decided |
| D-040 | Dec 11, 2026 | Should each game get a Role (Earner, Differentiator, etc.) in Refs? | No. Series keeps Core / Upcoming / Phase-out only. | We know what each game is for; a Role column adds nothing to how we work | Decided |
| D-041 | Dec 11, 2026 | Is Distribution a sales channel? | No. Dropped from the Channel list. | We sell to end customers, not middlemen | Decided |
| D-042 | Dec 29, 2026 | How does the app look and how is it laid out? | Home: analytics graphs plus an advanced search. Left sidebar: Inventory Updates (Singles, Graded, Sealed), Inventory View (Singles, Graded, Sealed), Show Info (label generation, show transaction logs), Additional Analytics, Document Quick Links. Neutral colors with Trio brand accents and the logo. Light and dark mode with a toggle. Condensed tables, no product photos. A mockup is built from the current Excel data first. | Built for fast weekly work on a laptop; photos add upkeep for little benefit | Decided |
| D-043 | Dec 29, 2026 | Should v1 have a phone view, and for which screens? | Yes. Show list and lookup are designed for phone. Home and Inventory View are usable on a phone. Inventory Updates, Settings and Analytics are desktop-first but don't break on a phone. | Helpers can look up items and prices on their own phones at shows; entry work stays on the laptop | Decided |
| D-044 | Dec 29, 2026 | How is the show list opened and taken offline? | A quick "View show list" button in the sidebar opens it, with an option to download it for use without signal. Helpers see listing price and quantity, never cost. | Fast to reach at a show; the download covers poor show wifi (D-024) | Decided |
| D-045 | Dec 29, 2026 | How do helpers open the show list? | A shareable link, texted before a show. The page is view-only: search, view and download. It shows listing price and quantity only, never cost, and cannot change anything. It runs as its own small app that can only read the show list, separate from the main app. | Easiest for helpers; keeping it separate means the link can never reach the main inventory or any save action | Decided |
| D-046 | Dec 30, 2026 | How are inventory updates entered? | Each update type (Singles, Graded, Sealed) opens its own page from the sidebar. The page shows one line per update with the fields still to fill highlighted; a plus button adds a line. Lines that are complete are saved to the log; incomplete lines stay on the page. | Fast entry of several updates at once, and it's obvious what's missing | Decided |
| D-047 | Dec 30, 2026 | What goes in Document Quick Links? | A placeholder for now; the documents are decided later. | Not needed for v1 | Decided for now |
| D-048 | Dec 30, 2026 | How does the app keep two people's saves from clashing? | Saves take turns (one at a time), the current quantity is re-read before every save, and stock can't go below zero without a warning. | Two people can enter updates at the same time without overwriting each other or creating negative stock | Decided |
| D-049 | Jan 1, 2027 | Which Google account owns the Sheet and the app? | The Trio business Google account (triotcgames). | The system isn't tied to one person's personal account | Decided |
| D-050 | Jan 1, 2027 | How are inactive sales channels handled? | Every channel is Active or Inactive. Inactive channels (Rare Candy, Walmart) stay in the list for history and show grey in dropdowns; they can only be picked for a transaction when inventory is still tied to them. | Keeps past sales reportable without cluttering new entries | Decided |
| D-051 | Jan 1, 2027 | How does Price History start? | Load all real history: 10 inventory-total snapshots (Oct 2025 to Sep 2026), 8 singles snapshots per section, and the current price of every sealed SKU and slab. The first AI price pass also backfills past prices (monthly, 6 to 12 months) for the top sealed SKUs by value and all slabs, tagged Source: backfill. The last show list's prices are dated to the Collect-A-Con show (Sep 2026). | Gives price trends from day one without mixing estimates with recorded prices | Decided |
| D-052 | Jan 1, 2027 | What are the standard transaction types? | Sale; Purchase; Trade-In; Trade-Out; Inv Adj - Found Inventory; Inv Adj - Lost Inventory; Inv Adj - Opened Product; Inv Adj - Damaged; Correction (fixing a typo, not a physical change); Returned from Grading; plus Transfer and Sent for Grading, and Opening Balance for the system only. Old spellings map onto these; old rows labeled just "Trade" become Trade-In or Trade-Out by the sign of the quantity. | One list replaces 18+ spellings so reports are reliable | Decided |
| D-053 | Jan 1, 2027 | What are the standard channels and sources? | Channels (where it sold): Show (with the show: CCS, CAC, ComCS; ATL CAC is grouped with CAC), In-Person (a private meetup; replaces Private Sale), Shopify, TCGplayer, Pre-Order (a customer pre-ordered and we supplied it), Social Media - Claim Sale, Social Media - Meetup, Social Media - Shipped, and inactive Rare Candy and Walmart. Sources (where it came from): Distributor (MVP, GradedGuard, one more to name), Store (YouWannaSmash), In-Person deal, Owner - JB, Owner - ZB (personal items traded into the store). Buying a pre-order from a distributor is a Purchase from Distributor. Old rows with no show named get the show filled in from the date. Found Inventory is a transaction type, not a channel. | One clean list for reporting by channel and source | Decided |
| D-054 | Jan 1, 2027 | How are buyer and seller names recorded? | An optional Buyer or seller field, picked from a short People list with an add-new option. Used for pre-orders, trades with regulars and owner trades. Old names are merged (e.g. Chris S. = Chris Sampson) and moved into this field. | Names matter only for some rows, and a pick-list avoids duplicate spellings | Decided |
| D-055 | Jan 1, 2027 | How are existing costs and SKUs carried over, and what is the SKU format? | The 39 SKUs with an average cost keep it as their starting cost. SKUs move to a new format: a 3-letter game code, a hyphen, and the item's current 6-digit number (TP000082 becomes POK-000082). Codes: POK Pokémon, OPC One Piece, YGO Yu-Gi-Oh!, RFB Riftbound, NAR Naruto, MTG Magic, DGM Digimon, ACC Accessories, GUN Gundam, DBZ Dragonball, HOL Hololive, UAR Union Arena, WSS Weiss Schwarz, MSC Misc. Each item keeps its old code in a Legacy SKU column. Shopify SKUs are updated to match with a product export, a mapped CSV and a re-import. Rules: one code per game that never changes; the number runs across all games and is never reused; letters only before the hyphen and digits only after it, so O and 0 can't be confused; a new game gets its code before its first product arrives. | Readable game codes, one per game, with history kept through the Legacy SKU | Decided |

## Open questions

- [ ] Which source sets Market Price: TCGplayer market for sealed, Card Ladder comps for slabs, or something else?
- [ ] Should Accessories count as core (supplies we keep selling) or phase-out?
- [ ] For phase-out games, is there a target date or a price-cut rule for clearing stock?
- [ ] Are there other sheets or lists built from this workbook besides the Show List?

## Appendix: Show money count

How show revenue is counted. This sits outside inventory management, so it's kept here for reference. Decision IDs match the Decision Log.

| ID | Date | Question | Answer | Why | Status |
| --- | --- | --- | --- | --- | --- |
| D-018 | Nov 13, 2026 | How is show revenue measured? | By counting the money: cash by bill plus PayPal, Zelle, Venmo and CashApp, minus starting change and Spent | With no POS, the money count is the only real revenue figure | Decided |
| D-022 | Nov 13, 2026 | What does Spent on the Money tab cover? | Only buying inventory at the show, not costs such as booth fees | Keeps revenue net of buys; costs live in the tax file | Decided |
| D-026 | Nov 13, 2026 | How are purchases at shows captured today? | Best effort: photos of what was bought or traded, sent to the partner with notes on the deal. Mostly cash. | Fast at the table and works without wifi; the detail gets lost before it reaches the sheet | Current process; open to improving |
