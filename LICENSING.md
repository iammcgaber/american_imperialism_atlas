# Licensing

This repository holds two kinds of original work under two licenses, and it links to a great deal of work that belongs
to other people. This page says which is which and what may be added to the repo.

| What                                                        | Where                       | License                                                         |
| ----------------------------------------------------------- | --------------------------- | --------------------------------------------------------------- |
| Application code, scripts, configuration                    | everything outside `content/` | [MIT](LICENSE)                                                |
| Written content: entry text, summaries, metadata we compiled | `content/`                  | [CC BY-SA 4.0](content/LICENSE)                                 |
| Third-party data and libraries shipped with the site        | listed in the notices file  | Their own licenses, recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) |

Contributions are accepted under these same licenses (inbound = outbound). Opening a pull request means you agree that
your code is MIT-licensed and your writing is CC BY-SA 4.0, and that you have the right to license it.

## Reusing atlas content

Anyone may copy and adapt the entries in `content/`, including commercially, if they credit "Atlas of American
Imperialism contributors", link to the license, say whether they changed anything, and share their adaptation under
CC BY-SA 4.0. Bibliographic facts (titles, authors, dates, URLs of sources) are not copyrightable and carry no
restriction.

## Third-party material: link, don't copy

The atlas exists to point people to the record, not to republish it. The rules:

1. **Write in your own words.** Entry text must be original. Do not paste or lightly reword passages from books,
   articles, Wikipedia or other sites. Paraphrase from several sources and cite them.
2. **Short quotations only.** A quotation must be short, exact, in quotation marks and cited. The content check rejects
   any quotation over 50 words. Quote a phrase when the exact words matter (for example, an order recorded in a
   memo), not to save writing.
3. **No copied media.** Do not commit images, video, audio, maps, PDFs or scanned documents made by others. The content
   check rejects images and embeds in entry bodies.
4. **Videos are links.** List videos in the entry's `videos` field. The app links to or embeds them from the platform
   that hosts them (YouTube, Vimeo, Internet Archive), using that platform's own player. Only list videos uploaded by
   the rights holder or published under a license that allows sharing; leave out obvious re-uploads of broadcasts or
   films.
5. **Sources are links and citations.** Cite and link to documents, books and articles. Never commit copies of them,
   even if they are freely available online.
6. **Public-domain and openly licensed material can be bundled, with a record.** U.S. federal government works (for
   example *Foreign Relations of the United States* volumes or Senate reports) are in the public domain, and material
   under CC0, CC BY or CC BY-SA can be included. Before committing any such file, add an entry to
   [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) with its source, author, license, the path where it lives in the
   repo and any changes made. Material with a NonCommercial (NC) or NoDerivatives (ND) license, or with no clear license, may be linked
   but not bundled.
7. **Libraries.** npm dependencies are not committed; their licenses travel with the packages. Assets from libraries
   that are copied or bundled into the built site (for example Leaflet's stylesheet or icon set) still get an entry in the notices file.

## Dependencies with their own terms

The MIT license covers only our code. PrimeVue 5 and PrimeIcons are distributed under the PrimeUI License, which is
commercial with a free Community License for some uses. Anyone who forks the atlas needs their own PrimeUI license, and
the key (`VITE_PRIMEUI_LICENSE`) is never committed. Leaflet is BSD-2-Clause, and its notice is reproduced in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## If something slips through

If you find material in the repo that seems to break these rules, or you hold rights in something here, open an issue.
It will be removed or relicensed promptly; removal is the default while the question is settled.
