"use client";

import React, { useState } from "react";
import Link from "next/link";
import { type Locale, localePath } from "@/lib/i18n";
import styles from "./HomeBranchesInteractiveMap.module.css";
import { branchesConfig, type BranchConfig } from "@/data/branches";
import { getDictionary } from "@/dictionaries";

interface HomeBranchesInteractiveMapProps {
  locale: Locale;
  noticeTitle?: string;
  noticeText?: string;
}

export const HomeBranchesInteractiveMap: React.FC<HomeBranchesInteractiveMapProps> = ({
  locale,
  noticeTitle,
  noticeText,
}) => {
  const [activeBranchId, setActiveBranchId] = useState<BranchConfig["id"]>("mg");
  const dict = getDictionary(locale);

  const activeBranch =
    branchesConfig.find((b) => b.id === activeBranchId) ?? branchesConfig[0];
  const branchText = dict.branchMap[activeBranch.id as keyof typeof dict.branchMap];
  const cityName = (branchText as { city?: string })?.city ?? activeBranch.id;
  const detailText = (branchText as { detail?: string })?.detail ?? "";
  const routeLabel = dict.branchMap.ui.routeBtn;
  const phoneLabel = dict.branchMap.ui.phoneLabel;
  const moreLabel = dict.branchMap.ui.moreDetails;
  const contactPath = localePath(locale, "kontakt");

  return (
    <div className={styles.mapCard}>
      {/* Top Interactive Toolbar */}
      <div className={styles.mapHeader}>
        <div className={styles.filterPills} role="tablist">
          {branchesConfig.map((b) => {
            const label =
              (dict.branchMap[b.id as keyof typeof dict.branchMap] as { city?: string })?.city ??
              b.id;
            const isActive = activeBranchId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.pillBtn} ${isActive ? styles.pillBtnActive : ""}`}
                onClick={() => setActiveBranchId(b.id)}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Google Maps Viewport */}
      <div className={styles.viewportWrap}>
        <iframe
          key={activeBranch.id}
          className={styles.mapIframe}
          src={activeBranch.mapEmbedUrl}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title={`NabiOta MVZ – ${cityName}`}
        />
      </div>

      {/* Selected Branch Quick Info Strip */}
      <div className={styles.branchInfoBar}>
        <div className={styles.branchInfoDetails}>
          <div className={styles.branchInfoRow}>
            <strong>{cityName}:</strong> {activeBranch.address}
            {detailText ? <span className={styles.branchDetailSep}> · {detailText}</span> : null}
          </div>
          <div className={styles.branchInfoRow}>
            {phoneLabel}:{" "}
            <a href={`tel:${activeBranch.phoneHref}`} className={styles.branchPhoneLink}>
              {activeBranch.phone}
            </a>
          </div>
        </div>
        <div className={styles.branchInfoActions}>
          <a
            href={activeBranch.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.routeBtn}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="3 11 22 2 13 21 11 13 3 11" />
            </svg>
            <span>{routeLabel}</span>
          </a>
          <Link href={contactPath} className={styles.contactLink}>
            {moreLabel} &rarr;
          </Link>
        </div>
      </div>

      {/* Notice Box below map */}
      <div className={styles.noticeBox}>
        <div className={styles.noticeIcon} aria-hidden="true">
          i
        </div>
        <div>
          <h4 className={styles.noticeTitle}>
            {noticeTitle || "Gemeinsame Patientenakte"}
          </h4>
          <p className={styles.noticeText}>
            {noticeText ||
              "Alle 3 Standorte sind digital vernetzt. Ihre Befunde und Behandlungsdaten stehen den Ärzten an jedem Standort sicher zur Verfügung."}
          </p>
        </div>
      </div>
    </div>
  );
};
