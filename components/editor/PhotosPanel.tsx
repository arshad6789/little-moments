"use client";
import { useState } from "react";
import { useBook } from "@/lib/store/scrapbook";
import { usePhotos } from "@/lib/store/photos";
import { isSlot } from "@/lib/scrapbook/types";
import { Button } from "@/components/ui/Button";
import { Group, Segmented } from "@/components/ui/Controls";
import { dropUnusedPages, emptyIn, fillBook, fillSlots, placePhoto, unusedPages, type AddAs } from "@/components/scrapbook/actions";
import { PhotoPicker } from "@/components/scrapbook/PhotoPicker";

const frames = (n: number) => (n === 1 ? "1 empty frame" : `${n} empty frames`);

export function PhotosPanel() {
  const { doc, album, workspace } = useBook();
  const photos = usePhotos((s) => s.photos);
  const book = workspace === "book";
  const [as, setAs] = useState<AddAs>(book ? "picture" : "print");
  const here = emptyIn(doc).length;
  const all = book ? (album?.pages ?? []).reduce((n, p) => n + emptyIn(p).length, 0) : here;
  const pages = book ? (album?.pages ?? []) : doc ? [doc] : [];
  const used = new Set(pages.flatMap((p) => p.els.map((e) => (isSlot(e) ? e.photoId : null))));
  const fresh = photos.some((p) => !used.has(p.id));
  const spare = book && !fresh && photos.length > 0 ? unusedPages(pages).length : 0;
  return (
    <Group title={here ? "Fill the frames" : "Add a photo"}>
      {all > 0 && (
        <p className="-mt-2 mb-3 text-[0.95rem] text-bark">
          {here > 0 ? `${frames(here)} on this page${book && all > here ? `, ${all} in the whole book` : ""}. Tap a frame to choose its photo, or pick one below.` : `This page is full. ${frames(all)} left in the rest of the book.`}
        </p>
      )}
      {photos.length > 0 && book && all > 0 && <Button className="mb-2 w-full" onClick={() => fillBook(photos)}>{fresh ? "Fill the whole book" : "Repeat photos in the empty frames"}</Button>}
      {spare > 0 && <Button variant="outline" className="mb-2 w-full" onClick={dropUnusedPages}>Remove {spare === 1 ? "1 page" : `${spare} pages`} with no photos</Button>}
      {photos.length > 0 && here > 0 && <Button variant={book ? "outline" : "primary"} className="mb-2 w-full" onClick={() => fillSlots(photos)}>{book ? "Fill only this page" : "Fill with my photos"}</Button>}
      {!here && (
        <div className="mb-3">
          <Segmented<AddAs> label="Add photos as" value={as} onChange={setAs} options={[{ value: "print", label: "Instax print" }, { value: "picture", label: "Plain photo" }]} />
        </div>
      )}
      <PhotoPicker onPick={(p) => placePhoto(p, undefined, as)} />
    </Group>
  );
}
