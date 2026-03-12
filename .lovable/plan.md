

# Movie & TV Streaming Platform — Phase 1: Browse & Discover

## Overview
A Netflix-inspired movie discovery platform with dark cinematic design, powered by TMDB API. Mobile-first, responsive for web and Android browsers.

## TMDB API Setup
- Use TMDB's free API for all movie/series data (posters, info, ratings, cast, trailers)
- Store the API key in the codebase (it's a public API key)

## Pages & Layout

### Global Navigation
- Top navbar with logo, search icon, category links, and mobile hamburger menu
- Dark theme throughout with cinematic feel

### Homepage
- **Hero Banner**: Auto-rotating slider featuring trending movies with backdrop image, title, description, play trailer button, and "More Info" button
- **Horizontal scroll sections**: Trending Now, Popular Movies, Top Rated, New Releases, Popular TV Series
- Each section shows scrollable movie poster cards with title, rating, and year on hover

### Browse/Categories Page
- Grid layout with category filters: Action, Comedy, Drama, Horror, Romance, Sci-Fi, Animation, Documentary, Kids, African, Hollywood, Korean Drama, Bollywood
- Infinite scroll or pagination for loading more results

### Movie Details Page
- Large backdrop + poster, title, year, genres, rating, runtime, full description
- Cast section with photos
- Embedded YouTube trailer player
- "Similar Movies" section
- Placeholder "Stream Now" button (for future streaming integration)

### TV Series Details Page
- Same as movie details plus season selector and episode list
- Each episode shows thumbnail, title, description, and a play button placeholder

### Search Page
- Real-time search by title with debouncing
- Filter options: genre, year, rating
- Results displayed as a responsive grid

## Design System
- Dark background with subtle gradients
- Accent color for CTAs (red/crimson like Netflix)
- Large poster images with hover zoom animations
- Smooth horizontal scroll carousels
- Modern typography, lazy-loaded images
- Fully responsive: optimized for mobile (486px viewport) through desktop

## Technical Approach
- React Router for navigation (Home, Browse, Movie Detail, Series Detail, Search)
- React Query for TMDB API data fetching with caching
- Lazy loading for images and route-based code splitting
- All data from TMDB API — no database needed for this phase

