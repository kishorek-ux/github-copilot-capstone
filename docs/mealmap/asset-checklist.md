# MealMap image asset checklist

This checklist records image assets and mappings for each image-dependent phase. Per FR-15 in the [approved requirements](../../requirements.md), image-dependent implementation must wait until the corresponding assets are supplied and approved. Approval applies only to the checked rows and does not approve other files in the asset folder.

## Intake and approval record

The repository contains image files under [`src/resources/`](../../src/resources/). The 15 menu images, one shared restaurant-card image, homepage hero, logo, and favicon listed below were identified by the human, their local paths and mappings were approved, and the human confirmed they are human-provided and not AI-generated. Other files in the folder remain unapproved and unmapped; do not use them unless the human explicitly identifies and approves them. The approved assets and their approved uses are summarized in the [asset manifest](./asset-manifest.md).

- Image-size/loading budget: **No numeric limit required**, per human decision on 2026-11-20. Use the approved original files as supplied; do not resize, recompress, convert, or replace them.
- Image approval is separate from the non-binding recommendations below. Confirm or change recommendations as part of your review.

## Onboarding assets

Complete and obtain human approval for each asset before implementing image-dependent onboarding.

| Checklist | Image needed and intended usage | Non-binding recommended aspect ratio / dimensions / format | Supplied local filename | Mapping to usage | Human approval |
|---|---|---|---|---|---|
| [x] | Homepage/hero image — homepage welcome/hero area | 16:9; 1600 × 900 px; WebP or JPEG | [Vibrant Indian Street Food Spread.png](../../src/resources/Vibrant%20Indian%20Street%20Food%20Spread.png) | [x] Map to homepage hero | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Logo — app branding in the onboarding shell | Flexible/wide; about 600 × 200 px; SVG or transparent PNG | [MealMap Food Delivery Logo.png](../../src/resources/MealMap%20Food%20Delivery%20Logo.png) | [x] Map to app logo | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Favicon — browser tab/app icon | 1:1; 512 × 512 px source; SVG or PNG (ICO also suitable) | [MealMap Orange Pin Icon.png](../../src/resources/MealMap%20Orange%20Pin%20Icon.png) | [x] Map to favicon | [x] Approved by Kishore-K_epam, 2026-11-20 |

## Discovery assets

Per FR-15 in the [approved requirements](../../requirements.md), the discovery checklist covers restaurant card and menu-item images. FR-9 in the same requirements specifies the shared menu and requires an image for each item. FR-16 requires a graceful fallback for a missing or failed image and appropriate alternative-text treatment; asset approval does not determine whether an image is informative or decorative.

### Restaurant card images

Usage: restaurant cards in the discovery view. The human approved one shared image for reuse across all 100 restaurant records in the requirements' “Approved sample catalog”; distinct per-restaurant images are not required.

| Checklist | Restaurant name / catalog record | Non-binding recommended aspect ratio / dimensions / format | Supplied local filename | Mapping to restaurant record/card | Human approval |
|---|---|---|---|---|---|
| [x] | All 100 restaurants in the approved sample catalog | 4:3; 1200 × 900 px; WebP or JPEG | [Vibrant Indian-Inspired Feast Spread.png](../../src/resources/Vibrant%20Indian-Inspired%20Feast%20Spread.png) | [x] Reuse for all restaurant cards | [x] Approved by Kishore-K_epam, 2026-11-20 |

The shared mapping applies to each of the 100 exact restaurant records; no separate per-restaurant asset mapping is pending.

### Menu-item images

Usage: each image appears with its menu item in the location-wide menu list and in the restaurant detail menu. The same approved menu item and image are reused across all restaurants because the catalog has one shared menu set. The names below reproduce the exact FR-9 menu list.

| Checklist | Menu item (FR-9) | Non-binding recommended aspect ratio / dimensions / format | Supplied local filename | Mapping to menu item | Human approval |
|---|---|---|---|---|---|
| [x] | Masala Dosa | 1:1; 1024 × 1024 px; WebP or JPEG | [Crispy Masala Dosa Thali.png](../../src/resources/Crispy%20Masala%20Dosa%20Thali.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Plain Dosa | 1:1; 1024 × 1024 px; WebP or JPEG | [Golden Dosa with Chutneys and Sambar.png](../../src/resources/Golden%20Dosa%20with%20Chutneys%20and%20Sambar.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Idli | 1:1; 1024 × 1024 px; WebP or JPEG | [South Indian Idli Platter Trio.png](../../src/resources/South%20Indian%20Idli%20Platter%20Trio.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Medu Vada | 1:1; 1024 × 1024 px; WebP or JPEG | [Golden Medu Vadas with Chutneys and Sambar.png](../../src/resources/Golden%20Medu%20Vadas%20with%20Chutneys%20and%20Sambar.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Pesarattu | 1:1; 1024 × 1024 px; WebP or JPEG | [Crispy Pesarattu with South Indian Chutneys.png](../../src/resources/Crispy%20Pesarattu%20with%20South%20Indian%20Chutneys.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Pongal | 1:1; 1024 × 1024 px; WebP or JPEG | [South Indian Ven Pongal Feast.png](../../src/resources/South%20Indian%20Ven%20Pongal%20Feast.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Upma | 1:1; 1024 × 1024 px; WebP or JPEG | [South Indian Upma Feast.png](../../src/resources/South%20Indian%20Upma%20Feast.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Sambar Rice | 1:1; 1024 × 1024 px; WebP or JPEG | [Vibrant South Indian Sambar Rice Thali.png](../../src/resources/Vibrant%20South%20Indian%20Sambar%20Rice%20Thali.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Curd Rice | 1:1; 1024 × 1024 px; WebP or JPEG | [Colorful Curd Rice with Pickle.png](../../src/resources/Colorful%20Curd%20Rice%20with%20Pickle.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Chicken Biryani | 1:1; 1024 × 1024 px; WebP or JPEG | [Golden Chicken Biryani Feast.png](../../src/resources/Golden%20Chicken%20Biryani%20Feast.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Chicken Curry | 1:1; 1024 × 1024 px; WebP or JPEG | [Aromatic Chicken Curry with Cilantro.png](../../src/resources/Aromatic%20Chicken%20Curry%20with%20Cilantro.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Paneer Butter Masala | 1:1; 1024 × 1024 px; WebP or JPEG | [Creamy Paneer Butter Masala Feast.png](../../src/resources/Creamy%20Paneer%20Butter%20Masala%20Feast.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Veg Thali | 1:1; 1024 × 1024 px; WebP or JPEG | [Vibrant Indian Vegetarian Thali Feast.png](../../src/resources/Vibrant%20Indian%20Vegetarian%20Thali%20Feast.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Filter Coffee | 1:1; 1024 × 1024 px; WebP or JPEG | [Frothy South Indian Filter Coffee.png](../../src/resources/Frothy%20South%20Indian%20Filter%20Coffee.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |
| [x] | Gulab Jamun | 1:1; 1024 × 1024 px; WebP or JPEG | [Glossy Gulab Jamun with Pistachios.png](../../src/resources/Glossy%20Gulab%20Jamun%20with%20Pistachios.png) | [x] Shared menu item; reused across all restaurants | [x] Approved by Kishore-K_epam, 2026-11-20 |

## Phase gate

Before each image-dependent phase, confirm that its checklist entries are complete, the local files were supplied, and the human explicitly approved every asset and mapping. If any item is missing or unapproved, pause that image-dependent implementation; do not substitute a placeholder, generated image, download, external URL, or external image service. The human decided on 2026-11-20 that no numeric image-size/loading limit is required and that the approved original files are to be used unchanged.
