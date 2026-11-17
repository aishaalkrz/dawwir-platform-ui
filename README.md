# Dawwir (دوّر) · Job Platform

An Arabic job platform that connects job seekers with companies. People and companies sign up separately, job seekers find and save jobs and apply to them, and companies post openings, review applicants and manage their team. Admins oversee users and companies.

This is the frontend of our university graduation project: an Angular 20 app in an Nx workspace that talks to an ASP.NET Core 8 API. It's a fork of [TeamUniversity/platform-jobs-ui](https://github.com/TeamUniversity/platform-jobs-ui), where the team built it.

**Stack:** Angular 20 · TypeScript · Nx · SCSS · RxJS · SignalR · ngx-toastr · ASP.NET Core 8 API

## Features

**Public pages**
- Home page with job search, the latest openings with salary ranges, and an about section
- Contact form

**Accounts**
- Separate sign-up for job seekers and for companies
- Log in, forgot password and reset password
- Switching between accounts, and a prompt to complete the profile after sign-up

**Job seekers**
- Browse jobs and view job details
- Save jobs to apply to later
- Browse companies and see each company's open jobs
- Manage a profile with LinkedIn and GitHub links

**Companies**
- Add, edit and view job openings
- Review applications with search and filters
- Manage a company profile
- Build a team: invite members by email and give each a role

**Admins**
- List and manage users and companies, and view company details
- Platform settings

**Notifications**
- Real-time notifications pushed from the API over SignalR

## Project structure

```
src/app/pages/
  home/               Hero, job search, latest jobs, about, contact
  user-home/          Job seeker dashboard: jobs, saved jobs, companies, profile, settings
  company-home/       Company dashboard: jobs, applications, team, profile, settings
  admin-dashboard/    Admin control panel: users, companies, settings
  notifications/      Notifications page
src/app/services/     API services and the SignalR notifications hub
libs/
  features/auth/      Login, register, forgot and reset password
  data-access/auth/   Authentication service and state
  shared/ui/          Header, account switcher and notifications
```

## Running locally

The app expects the API at `https://localhost:7160`. Change `apiBase` and `signalR.hubUrl` in `src/environments/environment.ts` if yours runs elsewhere.

```bash
npm install --legacy-peer-deps
npx nx serve platform-jobs-ui
```

Then open `http://localhost:4200`. To build for production, run `npx nx build platform-jobs-ui`.

## Team

- **Aisha Alkrz** ([@aishaalkrz](https://github.com/aishaalkrz))
- **Ahlam Mousa** ([@AhlamMousaI](https://github.com/AhlamMousaI))
- **Hadeel Suleman** ([@hadeel-suleman](https://github.com/hadeel-suleman))
