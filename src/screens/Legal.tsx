// صفحة قانونية واحدة بتعرض سياسة الخصوصية أو الشروط — نفس التنسيق الاتنين،
// المحتوى من src/legal.ts عشان يفضل مراجَع ومحدّث في مكان واحد.

import { useNavigate } from 'react-router-dom'
import { BottomNav } from '../components/BottomNav'
import { Icon } from '../components/Icon'
import { ScreenHeader } from '../components/ScreenHeader'
import { PRIVACY, TERMS, type LegalDoc } from '../legal'
import { formatDate } from '../store'
import { useI18n } from '../i18n'

function Doc({ doc }: { doc: LegalDoc }) {
  return (
    <>
      <header className="legal__head">
        <h1>{doc.title}</h1>
        <p className="legal__sub">{doc.subtitle}</p>
        <span className="legal__stamp">
          <Icon name="clock" size={13} /> آخر تحديث: {formatDate(doc.updated)}
        </span>
      </header>

      <p className="legal__intro">{doc.intro}</p>

      <nav className="legal__toc" aria-label="محتويات الصفحة">
        {doc.sections.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} onClick={(e) => {
            e.preventDefault()
            document.getElementById(s.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}>
            <span>{i + 1}</span>{s.title}
          </a>
        ))}
      </nav>

      {doc.sections.map((section, i) => (
        <section key={section.id} id={section.id} className="legal__section">
          <h2><span className="legal__num">{i + 1}</span>{section.title}</h2>
          {section.blocks.map((block, j) => {
            if (block.kind === 'p') return <p key={j}>{block.text}</p>
            if (block.kind === 'note') return <p key={j} className="legal__note"><Icon name="info" size={14} /> {block.text}</p>
            if (block.kind === 'list') {
              return (
                <ul key={j} className="legal__list">
                  {block.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              )
            }
            return (
              <div key={j} className="legal__table-wrap">
                <table className="legal__table">
                  <thead>
                    <tr>{block.head.map((h) => <th key={h}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, ri) => (
                      <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })}
        </section>
      ))}
    </>
  )
}

export function LegalScreen({ kind }: { kind: 'privacy' | 'terms' }) {
  const navigate = useNavigate()
  const { lang } = useI18n()
  const doc = kind === 'privacy' ? PRIVACY : TERMS

  return (
    <div className="screen screen--with-nav">
      <ScreenHeader
        title={doc.title}
        subtitle={doc.subtitle}
        onBack={() => navigate('/settings')}
      />

      <main className="screen__body legal">
        {/* النص العربي هو المرجع، فبنقولها بصراحة لو الواجهة بلغة تانية */}
        {lang !== 'ar' && (
          <p className="legal__note">
            <Icon name="info" size={14} />{' '}
            {lang === 'fr'
              ? 'Cette page juridique n’est disponible qu’en arabe ; la version arabe fait foi.'
              : 'This legal page is available in Arabic only; the Arabic text is the reference version.'}
          </p>
        )}

        <Doc doc={doc} />

        <div className="legal__foot">
          <button type="button" className="link-more" onClick={() => navigate(kind === 'privacy' ? '/terms' : '/privacy')}>
            {kind === 'privacy' ? 'اقرا كمان: الشروط والأحكام' : 'اقرا كمان: سياسة الخصوصية'}
          </button>
          <button type="button" className="link-more" onClick={() => navigate('/support')}>عندك سؤال؟ كلّم الدعم</button>
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
