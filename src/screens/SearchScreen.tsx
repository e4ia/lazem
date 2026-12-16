// شاشة البحث: خانة واحدة بتدوّر في خدمات الحكومة، صفحات التطبيق، بلاغاتك،
// المعالم، وأرقام الطوارئ — والنتائج مقسّمة بنوعها.

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { searchAll } from '../search'
import { useApp } from '../store'
import { t } from '../i18n'

export function SearchScreen() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const { reports } = useApp()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const inputRef = useRef<HTMLInputElement>(null)

  // الكيبورد بيفتح على الخانة على طول — البحث محتاج كتابة
  useEffect(() => { inputRef.current?.focus() }, [])

  useEffect(() => {
    setQuery(params.get('q') ?? '')
  }, [params])

  const groups = useMemo(() => searchAll(query, reports), [query, reports])
  const total = groups.reduce((sum, g) => sum + g.items.length, 0)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setParams(query.trim() ? { q: query.trim() } : {})
  }

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader title={t('البحث')} subtitle={t('خدمات، بلاغات، ومعالم في مكان واحد')} onBack={() => navigate(-1)} />

      <main className="screen__body">
        <form className="search search--page" onSubmit={submit} role="search">
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('اكتب اسم خدمة، بلاغ، أو معلم')}
            aria-label={t('البحث')}
          />
          {query && (
            <button type="button" className="icon-btn icon-btn--ghost" aria-label={t('مسح')} onClick={() => { setQuery(''); setParams({}) }}>
              <Icon name="close" size={16} />
            </button>
          )}
        </form>

        {!query.trim() && (
          <div className="search-suggest">
            <p className="set-row__hint">{t('جرّب: قمامة، محفظة، الدقي، إسعاف، فاتورة.')}</p>
          </div>
        )}

        {query.trim() && total === 0 && (
          <div className="empty-card">
            <Icon name="search" size={26} />
            <strong>{t(t('مفيش نتائج لـ «{q}»'), { q: query })}</strong>
            <p>{t('جرّب كلمة أقصر، أو ابحث باسم الجهة زي «الصحة» أو «التموين».')}</p>
          </div>
        )}

        {groups.map((group) => (
          <section className="section" key={group.key}>
            <div className="section__head">
              <h2>{t(group.title)}</h2>
              <span className="section__hint">{group.items.length}</span>
            </div>
            <div className="list">
              {group.items.map((item) => (
                <a
                  key={item.id}
                  href={item.to}
                  className="row"
                  onClick={(e) => {
                    if (item.to.startsWith('tel:')) return
                    e.preventDefault()
                    navigate(item.to)
                  }}
                >
                  <span className="row__icon"><Icon name={item.icon} size={19} /></span>
                  <span className="row__text">
                    <span className="row__title">{t(item.title)}</span>
                    <span className="row__meta">{t(item.meta)}</span>
                  </span>
                  <Icon name={item.kind === 'emergency' ? 'phone' : 'chevron-left'} size={17} />
                </a>
              ))}
            </div>
          </section>
        ))}
      </main>

      <BottomNav />
    </div>
  )
}
