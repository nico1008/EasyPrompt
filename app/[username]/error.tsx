"use client";

import "./profile.css";

export default function ProfileError({ reset }: { reset: () => void }) {
  return (
    <main className="profile-page">
      <section className="creator-empty panel" role="alert">
        <h1>Couldn’t load this profile</h1>
        <p>There was a problem loading the public details. Please try again.</p>
        <button className="btn btn-ghost btn-sm" onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
