# JD Go

[Open the rides and parcel demo](https://ayerprabin.github.io/jd-go/)

Plan a route in western Nepal, compare sample fares and save a ride or parcel. Use the Rider page in the same browser tab to accept and complete a request. Open My trips to review history, reuse a route or print a trip summary.

This static preview uses session storage. It has no real authentication, dispatch or payments. Use sample details. Opening Google Maps shares your route with Google. Signing out clears the tab's demo data.

## Presentation

[Download the JD Go PowerPoint](https://ayerprabin.github.io/jd-go/presentation/JD-Go-Showcase.pptx)

The deck includes speaker notes for two presenters. Slides 1 to 6 cover the customer request and fare estimate. Slides 7 to 12 follow the rider through delivery and trip history.

## Run locally on Windows

Install Python 3.10 or later, download the repository and run `Start-JD-Go.cmd`. Open [JD Go locally](http://127.0.0.1:8765/) while the terminal stays open. Press Ctrl+C to stop the server.

The local demo stores trips in `%LOCALAPPDATA%\JDGo\trips.sqlite3`. Signing out keeps the saved history. Anyone on the laptop can enter the same demo name and view those trips. Use fictional details only.

## Demo fares

pricing.js contains the coordinates and base/per-km rates for this demo. Suggested stops and latitude/longitude pairs use straight-line distance rounded to tenths of a kilometre. Custom routes require an entered distance. Totals round to whole rupees. Past records keep the saved fare.

Approximate landmark references include [Mahendranagar bus station](https://mapcarta.com/W435501537), [Mahakali Hospital](https://newikis.com/en/Mahakali_Provincial_Hospital), [Dodhara Chandani Bridge](https://en.wikipedia.org/wiki/Dodhara_Chandani_Bridge), [Jhalari](https://mapcarta.com/28263014), [Dhangadhi Airport](https://mapcarta.com/27682914) and [Dhangadhi Bus Park](https://mapcarta.com/N1459879748). Mapcarta locations use OpenStreetMap contributors' data. These are estimates, not driving directions.
