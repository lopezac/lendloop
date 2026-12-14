import Image from "next/image";
import { Account } from "./account";
import { Catalog } from "./catalog";

export default function Home() {
  return (
    <div className="container">
      <header>
        <div className="brand">
          <svg
            width="46"
            height="28"
            viewBox="0 0 80 48"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="24" cy="24" r="19" stroke="#078463" strokeWidth="10" />
            <circle
              cx="56"
              cy="24"
              r="19"
              stroke="currentColor"
              strokeWidth="10"
            />
            <path
              d="M24 5a19 19 0 0 1 19 19"
              stroke="#078463"
              strokeWidth="10"
            />
          </svg>
          LendLoop
        </div>
        {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && <Account />}
      </header>
      <main>
        <section className="hero">
          <h1>
            Borrow what you need. <span>Lend what you don’t.</span>
          </h1>
          <Image
            src="/toolbox.svg"
            width={440}
            height={290}
            alt=""
            loading="eager"
          />
        </section>
        <Catalog />
      </main>
    </div>
  );
}
