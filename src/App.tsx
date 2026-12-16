import { useMemo, useState } from 'react'
import './App.css'

type Section = 'Home' | 'Live TV' | 'Movies' | 'Series' | 'My List'

type CatalogItem = {
  id: string
  title: string
  kind: 'Movie' | 'Series'
  genre: string
  year: string
  description: string
  image: string
  tone: string
  detail: string
}

type Channel = {
  id: string
  name: string
  show: string
  category: string
  now: string
  next: string
  tone: string
  mark: string
}

type PlaybackTarget = {
  title: string
  subtitle: string
  image?: string
  live?: boolean
}

const catalog: CatalogItem[] = [
  {
    id: 'long-way-home',
    title: 'The Long Way Home',
    kind: 'Movie',
    genre: 'Adventure',
    year: '2025',
    description: 'One unexpected detour brings a family closer than ever.',
    image:
      'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1600&q=85',
    tone: '#9e7048',
    detail:
      'When a road trip takes an unexpected turn, the Bennett family discovers that the best parts of a journey are rarely on the map.',
  },
  {
    id: 'blue-hour',
    title: 'Blue Hour',
    kind: 'Series',
    genre: 'Drama',
    year: '2025',
    description: 'A small town, a fresh start, and room to grow.',
    image:
      'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=900&q=80',
    tone: '#387b92',
    detail:
      'A thoughtful, hopeful series about neighbors finding common ground along a windswept stretch of coast.',
  },
  {
    id: 'little-wild',
    title: 'Little Wild',
    kind: 'Series',
    genre: 'Kids',
    year: '2024',
    description: 'Big adventures for curious little minds.',
    image:
      'https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=900&q=80',
    tone: '#8b9861',
    detail:
      'Join best friends Pip and Moss as they explore the outdoors, ask big questions, and learn how to look after their world.',
  },
  {
    id: 'table-for-everyone',
    title: 'A Table for Everyone',
    kind: 'Series',
    genre: 'Food',
    year: '2025',
    description: 'Good food tastes better when it is shared.',
    image:
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
    tone: '#b66a3c',
    detail:
      'Home cooks invite us into their kitchens to share family recipes, meaningful traditions, and a seat at the table.',
  },
  {
    id: 'the-open-road',
    title: 'The Open Road',
    kind: 'Movie',
    genre: 'Adventure',
    year: '2024',
    description: 'Take the scenic route.',
    image:
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
    tone: '#56777b',
    detail:
      'A father and daughter set out to find the perfect place to watch the summer meteor shower.',
  },
  {
    id: 'small-wonders',
    title: 'Small Wonders',
    kind: 'Series',
    genre: 'Nature',
    year: '2024',
    description: 'The extraordinary world right outside.',
    image:
      'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80',
    tone: '#607d52',
    detail:
      'A warm, close-up look at the remarkable plants and animals sharing our everyday spaces.',
  },
  {
    id: 'second-sunday',
    title: 'Second Sunday',
    kind: 'Movie',
    genre: 'Comedy',
    year: '2025',
    description: 'Sometimes the best plans are no plans.',
    image:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=80',
    tone: '#a66e72',
    detail:
      'A lively family reunion turns into a weekend of mishaps, old stories, and one very important surprise.',
  },
  {
    id: 'makers-next-door',
    title: 'Makers Next Door',
    kind: 'Series',
    genre: 'Home',
    year: '2025',
    description: 'Clever ideas, made by hand.',
    image:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80',
    tone: '#8b765d',
    detail:
      'Meet the inventive neighbors turning overlooked spaces into useful, beautiful places for everyone.',
  },
]

const channels: Channel[] = [
  {
    id: 'family-now',
    name: 'CFamily Now',
    show: 'The Good Day Show',
    category: 'Lifestyle',
    now: 'A brighter start to your morning',
    next: 'Garden Notes · 9:30 AM',
    tone: '#e89a52',
    mark: 'CF',
  },
  {
    id: 'field-notes',
    name: 'Field Notes',
    show: 'Wild Neighbors',
    category: 'Nature',
    now: 'Stories from the natural world',
    next: 'Small Wonders · 10:00 AM',
    tone: '#9ac47a',
    mark: 'FN',
  },
  {
    id: 'gather',
    name: 'Gather',
    show: 'Around the Table',
    category: 'Food',
    now: 'Recipes and people worth sharing',
    next: 'A Table for Everyone · 9:45 AM',
    tone: '#e28a69',
    mark: 'GA',
  },
  {
    id: 'little-stars',
    name: 'Little Stars',
    show: 'Pip & Moss',
    category: 'Kids',
    now: 'Kind adventures for curious kids',
    next: 'Storytime Circle · 9:30 AM',
    tone: '#c59ce9',
    mark: 'LS',
  },
  {
    id: 'good-people',
    name: 'Good People',
    show: 'Our Town',
    category: 'Stories',
    now: 'Meet the people making a difference',
    next: 'Makers Next Door · 10:15 AM',
    tone: '#7fa7ce',
    mark: 'GP',
  },
]

const genres = ['All', 'Adventure', 'Comedy', 'Drama', 'Food', 'Kids', 'Nature', 'Home']
const navigation: Section[] = ['Home', 'Live TV', 'Movies', 'Series', 'My List']

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.6 2.8c0-.7.8-1.1 1.4-.7l7 5c.5.4.5 1.1 0 1.5l-7 5c-.6.4-1.4 0-1.4-.7V2.8Z" fill="currentColor" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="8.7" cy="8.7" r="5.8" />
      <path d="m13 13 4.1 4.1" />
    </svg>
  )
}

function App() {
  const [activeSection, setActiveSection] = useState<Section>('Home')
  const [query, setQuery] = useState('')
  const [activeGenre, setActiveGenre] = useState('All')
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set())
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null)
  const [playbackTarget, setPlaybackTarget] = useState<PlaybackTarget | null>(null)

  const visibleItems = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()

    return catalog.filter((item) => {
      const matchesSection =
        activeSection === 'Movies'
          ? item.kind === 'Movie'
          : activeSection === 'Series'
            ? item.kind === 'Series'
            : activeSection === 'My List'
              ? savedIds.has(item.id)
              : true
      const matchesGenre = activeGenre === 'All' || item.genre === activeGenre
      const matchesSearch =
        !searchTerm ||
        `${item.title} ${item.genre} ${item.description}`.toLowerCase().includes(searchTerm)

      return matchesSection && matchesGenre && matchesSearch
    })
  }, [activeGenre, activeSection, query, savedIds])

  const visibleChannels = channels.filter((channel) => {
    const searchTerm = query.trim().toLowerCase()
    return (
      (!searchTerm ||
        `${channel.name} ${channel.show} ${channel.category}`.toLowerCase().includes(searchTerm)) &&
      (activeSection !== 'Live TV' || !activeGenre || activeGenre === 'All')
    )
  })

  function chooseSection(section: Section) {
    setActiveSection(section)
    setActiveGenre('All')
  }

  function toggleSaved(id: string) {
    setSavedIds((current) => {
      const updated = new Set(current)
      if (updated.has(id)) updated.delete(id)
      else updated.add(id)
      return updated
    })
  }

  function startPlayback(target: PlaybackTarget) {
    setSelectedItem(null)
    setPlaybackTarget(target)
  }

  const isSearching = query.trim().length > 0
  const showHero = activeSection === 'Home' && !isSearching
  const showChannels = activeSection === 'Home' || activeSection === 'Live TV' || isSearching
  const sectionTitle = isSearching
    ? 'Search results'
    : activeSection === 'Home'
      ? 'Picked for you'
      : activeSection === 'My List'
        ? 'Your saved collection'
        : activeSection === 'Live TV'
          ? 'On demand, anytime'
          : `Explore ${activeSection.toLowerCase()}`

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => chooseSection('Home')} aria-label="CFamilyTV home">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="brand-name">CFamily<span>TV</span></span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((section) => (
            <button
              className={activeSection === section ? 'nav-link active' : 'nav-link'}
              key={section}
              onClick={() => chooseSection(section)}
              type="button"
            >
              {section}
              {section === 'Live TV' && <span className="nav-live-dot" />}
            </button>
          ))}
        </nav>

        <div className="topbar-tools">
          <label className="search-box">
            <SearchIcon />
            <input
              aria-label="Search shows and channels"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              type="search"
              value={query}
            />
            {query && (
              <button
                aria-label="Clear search"
                className="clear-search"
                onClick={() => setQuery('')}
                type="button"
              >
                ×
              </button>
            )}
          </label>
          <button className="profile-button" type="button" aria-label="Profile: Casey">
            C
          </button>
        </div>
      </header>

      <main>
        {showHero && (
          <section className="hero">
            <div className="hero-art" />
            <div className="hero-shade" />
            <div className="hero-copy">
              <p className="eyebrow"><span className="eyebrow-line" /> A CFamilyTV FEATURE</p>
              <h1>The Long<br />Way Home</h1>
              <div className="hero-meta">
                <span className="rating">ALL AGES</span>
                <span>2025</span>
                <span>Adventure</span>
                <span>1h 48m</span>
              </div>
              <p className="hero-description">
                One unexpected detour brings a family closer than ever. Find your way to a story
                worth sharing.
              </p>
              <div className="hero-actions">
                <button
                  className="button button-primary"
                  onClick={() => startPlayback({
                    title: 'The Long Way Home',
                    subtitle: 'Movie · Adventure · 2025',
                    image: catalog[0].image,
                  })}
                  type="button"
                >
                  <PlayIcon /> Watch now
                </button>
                <button className="button button-secondary" onClick={() => setSelectedItem(catalog[0])} type="button">
                  More info
                </button>
              </div>
              <div className="hero-pager" aria-label="Featured title 1 of 3">
                <span className="pager-current" />
                <span />
                <span />
                <span className="pager-label">FEATURED 01 / 03</span>
              </div>
            </div>
            <div className="hero-note">
              <span className="hero-note-spark">✳</span>
              <span>GOOD STORIES<br />BRING US CLOSER</span>
            </div>
          </section>
        )}

        {showChannels && (
          <section className="content-section live-section">
            <div className="section-heading">
              <div>
                <p className="section-kicker"><span className="live-indicator" /> ALWAYS ON</p>
                <h2>{activeSection === 'Live TV' ? 'Live TV' : 'Happening live'}</h2>
                <p className="section-subtitle">
                  {activeSection === 'Live TV'
                    ? 'Good company, any time of day.'
                    : 'Tune in to something good, right now.'}
                </p>
              </div>
              {activeSection !== 'Live TV' && (
                <button className="text-button" onClick={() => chooseSection('Live TV')} type="button">
                  Explore live TV <span aria-hidden="true">→</span>
                </button>
              )}
            </div>

            {visibleChannels.length > 0 ? (
              <div className="channel-grid">
                {visibleChannels.map((channel, index) => (
                  <button
                    className="channel-card"
                    key={channel.id}
                    onClick={() =>
                      startPlayback({
                        title: channel.name,
                        subtitle: `Live now · ${channel.show}`,
                        live: true,
                      })
                    }
                    style={{ '--channel-tone': channel.tone, '--channel-index': index } as React.CSSProperties}
                    type="button"
                  >
                    <span className="channel-card-top">
                      <span className="channel-mark">{channel.mark}</span>
                      <span className="on-air"><i /> LIVE</span>
                    </span>
                    <span className="channel-now">{channel.show}</span>
                    <span className="channel-description">{channel.now}</span>
                    <span className="channel-progress"><i /></span>
                    <span className="channel-next">NEXT <b>{channel.next}</b></span>
                    <span className="channel-watch">Watch live <span aria-hidden="true">↗</span></span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="empty-state">No live channels match “{query}”. Try another search.</p>
            )}
          </section>
        )}

        <section className="content-section catalog-section">
          <div className="section-heading catalog-heading">
            <div>
              <p className="section-kicker">{isSearching ? 'FIND YOUR NEXT FAVORITE' : 'A LITTLE SOMETHING FOR EVERYONE'}</p>
              <h2>{sectionTitle}</h2>
            </div>
            <span className="catalog-count">{visibleItems.length} TITLES</span>
          </div>

          {(activeSection === 'Home' || activeSection === 'Movies' || activeSection === 'Series' || isSearching) && (
            <div className="genre-list" aria-label="Filter by genre">
              {genres.map((genre) => (
                <button
                  className={activeGenre === genre ? 'genre-chip selected' : 'genre-chip'}
                  key={genre}
                  onClick={() => setActiveGenre(genre)}
                  type="button"
                >
                  {genre}
                </button>
              ))}
            </div>
          )}

          {visibleItems.length > 0 ? (
            <div className="title-grid">
              {visibleItems.map((item) => (
                <article className="title-card" key={item.id}>
                  <button
                    className="poster-button"
                    onClick={() => setSelectedItem(item)}
                    style={{ '--poster-tone': item.tone, backgroundImage: `linear-gradient(180deg, transparent 35%, rgba(7, 11, 16, .7)), url("${item.image}")` } as React.CSSProperties}
                    type="button"
                    aria-label={`More about ${item.title}`}
                  >
                    <span className="poster-kind">{item.kind}</span>
                    <span className="poster-hover"><PlayIcon /> DETAILS</span>
                    {savedIds.has(item.id) && <span className="saved-badge">IN MY LIST</span>}
                  </button>
                  <div className="title-card-info">
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.year} <span>·</span> {item.genre}</p>
                    </div>
                    <button
                      aria-label={savedIds.has(item.id) ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
                      className={savedIds.has(item.id) ? 'save-button saved' : 'save-button'}
                      onClick={() => toggleSaved(item.id)}
                      type="button"
                    >
                      {savedIds.has(item.id) ? '✓' : '+'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-catalog">
              <span className="empty-icon">✳</span>
              <h3>{activeSection === 'My List' ? 'Your list is ready for a good story.' : 'Nothing found just yet.'}</h3>
              <p>
                {activeSection === 'My List'
                  ? 'Save a film or series with the + button and it will be waiting here.'
                  : 'Try a different title or choose another category.'}
              </p>
              {activeSection === 'My List' && (
                <button className="button button-secondary" onClick={() => chooseSection('Home')} type="button">
                  Browse titles
                </button>
              )}
            </div>
          )}
        </section>

        <section className="family-banner">
          <div className="family-banner-spark">✳</div>
          <div>
            <p className="section-kicker">MADE FOR SHARED MOMENTS</p>
            <h2>More good things.<br /><em>More time together.</em></h2>
          </div>
          <p className="family-banner-note">
            Thoughtful entertainment for the whole household. Discover a new favorite, then make
            it a family tradition.
          </p>
          <button className="button button-light" onClick={() => chooseSection('Series')} type="button">
            Explore the collection <span aria-hidden="true">→</span>
          </button>
        </section>
      </main>

      <footer className="site-footer">
        <a className="footer-brand" href="#" onClick={() => chooseSection('Home')}>CFamily<span>TV</span></a>
        <p>Good stories bring us closer.</p>
        <span className="footer-note">A DEMO EXPERIENCE · STREAMING SOURCE NOT CONNECTED</span>
      </footer>

      {selectedItem && (
        <div className="modal-backdrop" onClick={() => setSelectedItem(null)} role="presentation">
          <section
            aria-labelledby="details-title"
            aria-modal="true"
            className="details-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div
              className="details-art"
              style={{ backgroundImage: `linear-gradient(180deg, transparent, #111821), url("${selectedItem.image}")` }}
            />
            <button className="modal-close" onClick={() => setSelectedItem(null)} type="button" aria-label="Close details">×</button>
            <div className="details-content">
              <p className="section-kicker">{selectedItem.kind.toUpperCase()} · {selectedItem.genre.toUpperCase()}</p>
              <h2 id="details-title">{selectedItem.title}</h2>
              <p className="details-meta">{selectedItem.year} <span>·</span> All ages <span>·</span> {selectedItem.kind}</p>
              <p className="details-description">{selectedItem.detail}</p>
              <div className="details-actions">
                <button
                  className="button button-primary"
                  onClick={() =>
                    startPlayback({
                      title: selectedItem.title,
                      subtitle: `${selectedItem.kind} · ${selectedItem.genre} · ${selectedItem.year}`,
                      image: selectedItem.image,
                    })
                  }
                  type="button"
                >
                  <PlayIcon /> Watch now
                </button>
                <button className="button button-secondary" onClick={() => toggleSaved(selectedItem.id)} type="button">
                  {savedIds.has(selectedItem.id) ? '✓ In My List' : '+ Add to My List'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {playbackTarget && (
        <div className="modal-backdrop" onClick={() => setPlaybackTarget(null)} role="presentation">
          <section
            aria-labelledby="player-title"
            aria-modal="true"
            className="player-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <button className="modal-close" onClick={() => setPlaybackTarget(null)} type="button" aria-label="Close player">×</button>
            <div
              className={playbackTarget.live ? 'player-stage player-live' : 'player-stage'}
              style={playbackTarget.image ? { backgroundImage: `linear-gradient(0deg, rgba(6, 9, 13, .78), rgba(6, 9, 13, .25)), url("${playbackTarget.image}")` } : undefined}
            >
              <span className="player-mark">CF<span>TV</span></span>
              <span className="player-play"><PlayIcon /></span>
              <span className="player-demo-label">{playbackTarget.live ? 'LIVE CHANNEL PREVIEW' : 'DEMO PLAYER'}</span>
            </div>
            <div className="player-caption">
              <div>
                <h2 id="player-title">{playbackTarget.title}</h2>
                <p>{playbackTarget.subtitle}</p>
              </div>
              <p className="player-notice">Playback is a demo. Connect a licensed stream source to enable video.</p>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
