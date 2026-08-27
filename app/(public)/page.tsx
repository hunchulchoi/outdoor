import Image from "next/image";
import Link from "next/link";

import brandMark from "@/assets/feeld-mark.png";
import lakeCamp from "@/assets/lake-camp.png";

const stays = [
  { badge: "EDITOR'S PICK", region: "강원 · 홍천", title: "고요한 물가 캠프", description: "호수 바로 앞, 오직 열두 팀만을 위한 자리", price: "78,000원", position: "72%" },
  { badge: "NEW", region: "경기 · 양평", title: "잣나무 숲의 하루", description: "짙은 숲 내음과 데크 위의 아침", price: "64,000원", position: "18%" },
  { badge: "PET FRIENDLY", region: "충북 · 제천", title: "초록 들판 스테이", description: "반려견과 마음껏 달리는 넓은 잔디 사이트", price: "82,000원", position: "46%" },
];

export default function HomePage() {
  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="FEELD 홈">
          <Image src={brandMark} alt="" width={34} height={34} priority />
          <span>FEELD<i>.</i></span>
        </Link>
        <nav aria-label="주요 메뉴">
          <Link href="#discover">둘러보기</Link>
          <Link href="#field-note">필드노트</Link>
          <Link href="#about">서비스 소개</Link>
        </nav>
        <Link className="my-link" href="/my/reservations">MY</Link>
      </header>

      <main>
        <section className="hero">
          <Image src={lakeCamp} alt="고요한 호숫가 캠핑 사이트" fill priority sizes="100vw" />
          <div className="hero-shade" />
          <div className="hero-copy">
            <p className="eyebrow">WEEKEND CURATION · 08</p>
            <h1>조용한 물가에서<br />맞이하는 저녁</h1>
            <p>도시에서 두 시간, 나무와 물소리만 남는 곳.<br />이번 주말을 위한 세 곳을 골랐습니다.</p>
            <Link href="#discover">컬렉션 보기 <span aria-hidden="true">↗</span></Link>
          </div>
        </section>

        <section className="search-shell" id="discover">
          <form className="search-bar" role="search" aria-label="캠핑장 검색" action="/search">
            <label><span>어디로 떠날까요?</span><select name="region" defaultValue=""><option value="">전체 지역</option><option>강원</option><option>경기</option><option>충북</option></select></label>
            <label><span>체크인</span><input name="checkIn" type="date" /></label>
            <label><span>체크아웃</span><input name="checkOut" type="date" /></label>
            <label><span>인원</span><select name="guests" defaultValue="2"><option value="1">1명</option><option value="2">2명</option><option value="3">3명</option><option value="4">4명</option></select></label>
            <button type="submit" aria-label="캠핑장 검색하기">검색</button>
          </form>
        </section>

        <section className="stay-section" aria-labelledby="curated-title">
          <div className="section-heading">
            <div><p className="eyebrow dark">CURATED STAYS</p><h2 id="curated-title">지금, 가기 좋은 곳</h2></div>
            <p>필드 에디터가 직접 고른<br />계절에 꼭 맞는 캠핑 스테이</p>
          </div>
          <nav className="filter-preview" aria-label="추천 조건">
            <Link className="active" href="/search">전체 캠핑장 보기</Link>
            <Link href="/search?tag=%EC%88%B2%EC%86%8D">숲속 캠핑장 보기</Link>
            <Link href="/search?tag=%EB%AC%BC%EA%B0%80">물가 캠핑장 보기</Link>
            <Link href="/search?tag=%EB%B0%98%EB%A0%A4%EB%8F%99%EB%AC%BC">반려동물 캠핑장 보기</Link>
            <Link href="/search?tag=%EC%B0%A8%EB%B0%95">차박 캠핑장 보기</Link>
          </nav>
          <div className="stay-grid">
            {stays.map((stay) => (
              <article className="stay-card" key={stay.title}>
                <div className="stay-image" style={{ "--image-position": stay.position } as React.CSSProperties}>
                  <Image src={lakeCamp} alt="" fill sizes="(max-width: 760px) 82vw, 33vw" />
                  <span className="badge">{stay.badge}</span>
                </div>
                <div className="card-meta"><span>{stay.region}</span><span>★ 4.9</span></div>
                <h3>{stay.title}</h3><p>{stay.description}</p>
                <div className="price"><strong>{stay.price}</strong> / 1박</div>
              </article>
            ))}
          </div>
        </section>

        <section className="field-note" id="field-note">
          <div><p className="eyebrow">FIELD NOTE · VOL. 07</p><h2>불을 피우고,<br />천천히 먹는다는 것</h2><p>지역의 좋은 재료를 오래 바라보고<br />밖에서 제대로 즐기는 방법에 관하여.</p></div>
          <div className="field-art" aria-hidden="true"><span /></div>
        </section>
      </main>
      <footer id="about"><strong>FEELD</strong><span>밖에서 보내는 좋은 하루를 큐레이션합니다.</span></footer>
    </>
  );
}
