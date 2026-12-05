# WordPress Google Drive HTML Converter

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![BeautifulSoup4](https://img.shields.io/badge/Parser-BeautifulSoup4-4B8BBE)
![Jupyter](https://img.shields.io/badge/Notebook-Jupyter-F37626?logo=jupyter&logoColor=white)
![CLI](https://img.shields.io/badge/Interface-CLI%20%28argparse%29-4EAA25?logo=gnubash&logoColor=white)
![WordPress](https://img.shields.io/badge/Target-WordPress-21759B?logo=wordpress&logoColor=white)
![Processing](https://img.shields.io/badge/Mode-Local%20%2F%20Offline-2EA44F)
![License](https://img.shields.io/badge/License-MIT-lightgrey)

A local, offline Python utility available as both an interactive **Jupyter Notebook (`.ipynb`)** and a standalone **Command-Line Interface (`.py`)** that converts legacy WordPress HTML containing heavy Google Drive `<iframe>` embeds into lightweight, native HTML5 `<details>` and `<summary>` components with a **Click-to-Load PDF Preview** architecture.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Project Structure](#project-structure)
- [Prerequisites & Installation](#prerequisites--installation)
- [Usage](#usage)
  - [Option 1: Interactive Mode via Jupyter Notebook (`.ipynb`)](#option-1-interactive-mode-via-jupyter-notebook-ipynb)
  - [Option 2: Standalone CLI Mode via Python Script (`.py`)](#option-2-standalone-cli-mode-via-python-script-py)
- [How It Works (Workflow)](#how-it-works-workflow)
- [Jupyter Notebook (`.ipynb`) vs. Python CLI (`.py`)](#jupyter-notebook-ipynb-vs-python-cli-py)
- [Conversion Example](#conversion-example)
- [Supported Formats & Compatibility](#supported-formats--compatibility)
- [Safety & Validation Guarantees](#safety--validation-guarantees)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Embedding multiple Google Drive `<iframe>` elements on a single WordPress page triggers simultaneous network requests, high browser memory usage, and slow page load times. **WordPress Google Drive HTML Converter** resolves this locally before publishing—without connecting to your WordPress database, WordPress REST API, or Google Drive API.

Both the notebook and CLI share the exact same core conversion engine (`parse_drive_url()` and `convert_html()`), extracting Google Drive File IDs and `resourcekey` parameters, unwrapping simple `[su_spoiler]` shortcodes, validating DOM integrity, and generating clean HTML5 `<details>` blocks ready for WordPress alongside a **Google Drive Preview Manager** frontend script.

---

## Key Features

- **100% Local & Offline Processing:** No external network requests, API tokens, or database connections required.
- **Dual Execution Modes:** Use `wordpress_gdrive_converter.ipynb` for interactive cell-by-cell inspection, or `wordpress_gdrive_converter.py` (`argparse` CLI) for direct execution in CMD, PowerShell, Laragon Terminal, or batch scripts.
- **Automatic File ID & `resourcekey` Extraction:** Validates HTTPS `drive.google.com` URLs and preserves `resourcekey` access parameters.
- **Smart Shortcode Handling:** Unwraps simple `[su_spoiler]` tags surrounding Google Drive iframes while flagging complex shortcodes or `[embeddoc]` for manual review.
- **Encoding & Filename Resilience:** Supports `.html` and `.htm` files, filenames containing spaces, and both `UTF-8` and `UTF-8 BOM` encodings.
- **Non-Destructive Timestamped Backups:** Saves an untouched copy as `original.html` next to `converted.html` inside timestamped output folders (`YYYYMMDD_HHMMSS_ffffff`).
- **Built-in Validation & Idempotency:** Verifies converted HTML structure and ensures re-running the converter on already-converted HTML yields identical output.

---

## Project Structure

```text
wordpress-gdrive-converter/
├── wordpress_gdrive_converter.ipynb   # Interactive Jupyter Notebook workflow
├── wordpress_gdrive_converter.py      # Standalone Python CLI script (argparse)
├── requirements.txt                   # Core Python dependency (beautifulsoup4)
├── input.html                         # Sample input file with legacy WordPress HTML
├── README.md                          # Project documentation
└── wordpress_html_output/             # Auto-generated output directory (default)
    └── 20261205_105000_123456/        # Timestamped run folder (YYYYMMDD_HHMMSS_ffffff)
        ├── original.html              # Exact backup of the source HTML before conversion
        └── converted.html             # Converted WordPress-ready HTML output
```

---

## Prerequisites & Installation

### System Requirements
- **Python:** 3.10 or higher (3.12 / 3.13 recommended)
- **Core Third-Party Dependency:** `beautifulsoup4`
- **Built-in Standard Libraries Used:** `argparse`, `pathlib`, `urllib.parse`, `re`, `datetime`, `sys`, `html.parser`
- **Optional (Only for `.ipynb`):** `jupyterlab` or `notebook` + `ipykernel` (not required for CLI execution)

### Setup Instructions

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/your-username/wordpress-gdrive-html-converter.git](https://github.com/your-username/wordpress-gdrive-html-converter.git)
   cd wordpress-gdrive-html-converter
   ```

2. **Create and activate a virtual environment (recommended):**

   **Windows (CMD / PowerShell / Laragon Terminal):**
   ```cmd
   python -m venv .venv
   .venv\Scripts\activate
   ```

   **Linux / macOS:**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. **Install the core dependency:**
   ```bash
   python -m pip install --upgrade pip
   python -m pip install -r requirements.txt
   ```
   *(Or install directly without `requirements.txt`: `python -m pip install beautifulsoup4`)*

4. **(Optional) Install Jupyter dependencies if using `.ipynb`:**
   ```bash
   python -m pip install jupyterlab notebook ipykernel
   python -m ipykernel install --user --name wordpress-gdrive-converter --display-name "Python (WordPress GDrive Converter)"
   ```

---

## Usage

### Option 1: Interactive Mode via Jupyter Notebook (`.ipynb`)

Ideal for step-by-step inspection, testing snippets, and reviewing inline reports.

1. Place your legacy WordPress HTML into `input.html` (or paste it directly into the `HTML_INPUT` variable cell).
2. Launch JupyterLab (or open `wordpress_gdrive_converter.ipynb` in VS Code with the Jupyter extension):
   ```bash
   jupyter lab
   ```
3. Run all cells sequentially to validate the conversion, inspect warnings, and generate `original.html` and `converted.html` inside `wordpress_html_output/<timestamp>/`.

---

### Option 2: Standalone CLI Mode via Python Script (`.py`)

Ideal for direct terminal execution (CMD, PowerShell, Laragon Terminal, Bash), `.bat` scripts, or automated workflows without needing Jupyter or IPython installed.

#### CLI-Specific Capabilities
- Accepts target file paths directly via command-line arguments (`.html` and `.htm`).
- Handles filenames and paths containing spaces when enclosed in quotes.
- Supports custom output directories (`-o` / `--output-dir`) and simulation mode (`--dry-run`).
- Returns standard exit codes (`0` on success, `1` on validation or file errors).

#### CLI Arguments

| Argument | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `input_file` | Yes | — | Path to the source `.html` or `.htm` file |
| `-o`, `--output-dir` | No | `wordpress_html_output` | Base directory for timestamped output folders |
| `--dry-run` | No | `False` | Run conversion and validation without writing files |
| `-h`, `--help` | No | — | Display CLI usage instructions and exit |

#### CLI Command Examples

*(Note: On Windows, you can use either `python` or the `py` launcher.)*

- **Standard execution:**
  ```bash
  python wordpress_gdrive_converter.py input.html
  ```

- **Filename containing spaces:**
  ```bash
  python wordpress_gdrive_converter.py "Academic Document.html"
  ```

- **Using an absolute file path:**
  ```bash
  python wordpress_gdrive_converter.py "D:\Documents\input.html"
  ```

- **Specifying a custom output directory:**
  ```bash
  python wordpress_gdrive_converter.py input.html --output-dir custom_output
  ```

- **Dry-run mode (preview conversion report & validation without saving files):**
  ```bash
  python wordpress_gdrive_converter.py input.html --dry-run
  ```

- **Display help menu:**
  ```bash
  python wordpress_gdrive_converter.py --help
  ```

#### Sample CLI Output

```text
D:\Projects\wordpress-gdrive-converter>python wordpress_gdrive_converter.py input.html
CONVERTED | ABC_123 | PDF Form
CONVERTED | DEF_456 | Academic Document
CONVERTED | GHI_789 | Student Guide
SKIP | [https://example.com/embed](https://example.com/embed) | Unsupported iframe URL

Converted: 3
Skipped: 1
Validation passed.
Review table structure manually.
Backup: wordpress_html_output\20261205_105000_123456\original.html
Output: wordpress_html_output\20261205_105000_123456\converted.html
```

---

## How It Works (Workflow)

```mermaid
flowchart TD
    A[CLI / Notebook Execution] --> B[Parse Input & Arguments]
    B --> C{Valid Input File?}
    C -- No --> D[Print Error & Exit Code 1]
    C -- Yes --> E[Read HTML UTF-8 / UTF-8 BOM]
    E --> F[BeautifulSoup HTML Parser]
    F --> G[Validate Google Drive URLs & Extract ID / resourcekey]
    G --> H[Convert Iframes & Simple su_spoiler to details/summary]
    H --> I[Validate Output Structure & Idempotency]
    I --> J{Dry Run?}
    J -- Yes --> K[Display Conversion Report Only]
    J -- No --> L[Create Timestamp Directory YYYYMMDD_HHMMSS_ffffff]
    L --> M[Save original.html Backup]
    M --> N[Save converted.html Output]
    K --> O[Exit Code 0]
    N --> O
```

---

## Jupyter Notebook (`.ipynb`) vs. Python CLI (`.py`)

| Feature | Jupyter Notebook (`.ipynb`) | Python CLI (`.py`) |
| :--- | :---: | :---: |
| **Jupyter Notebook / Lab required** | Yes | No |
| **Direct execution via CMD / Terminal** | Indirect | Yes |
| **Command-line file arguments** | No | Yes |
| **Requires editing source code per file** | Yes (to change input path/string) | No |
| **Google Drive URL & `resourcekey` validation** | Yes | Yes |
| **Automatic `original.html` backup** | Yes | Yes |
| **Timestamped output directory** | Yes | Yes |
| **Dry-run simulation mode (`--dry-run`)** | No | Yes |
| **Custom output directory (`--output-dir`)** | No | Yes |
| **CLI error handling & explicit exit codes** | No | Yes (`0` / `1`) |
| **Windows Task Scheduler / `.bat` automation** | Indirect | Yes |

---

## Conversion Example

### Before (`input.html` — Legacy WordPress HTML)

```html
[su_spoiler title="Show/Hide Document"]
<iframe
    src="[https://drive.google.com/file/d/EXAMPLE_FILE_ID/preview](https://drive.google.com/file/d/EXAMPLE_FILE_ID/preview)"
    title="PDF Document"
    width="650"
    height="500">
</iframe>
[/su_spoiler]
```

### After (`converted.html` — Native HTML5 Click-to-Load)

```html
<details class="gdrive-preview"
         data-file-id="EXAMPLE_FILE_ID"
         data-document-title="PDF Document">

    <summary>Show/Hide Document</summary>

    <div class="gdrive-preview-content">
        <div class="gdrive-frame-container"></div>

        <a href="[https://drive.google.com/file/d/EXAMPLE_FILE_ID/view](https://drive.google.com/file/d/EXAMPLE_FILE_ID/view)"
           target="_blank"
           rel="noopener noreferrer">
            Open in Google Drive
        </a>
    </div>

</details>
```

> **Frontend Integration Note:** `converted.html` pairs with an external vanilla JavaScript & CSS companion (**Google Drive Preview Manager**) loaded in your WordPress site. When a visitor expands `<details class="gdrive-preview">`, the script reads `data-file-id` (and `data-resource-key` when present) to dynamically inject the `<iframe>` inside `.gdrive-frame-container` on demand.

---

## Supported Formats & Compatibility

| Input Pattern / Element | Status | Behavior |
| :--- | :--- | :--- |
| `https://drive.google.com/file/d/<ID>/preview` | Supported | Automatically converted to `<details class="gdrive-preview">` |
| `https://drive.google.com/file/d/<ID>/view` | Supported | Automatically converted to `<details class="gdrive-preview">` |
| Google Drive URLs with `?resourcekey=...` | Supported | Preserves `resourcekey` for restricted file access |
| Multiple Google Drive iframes on one page | Supported | Converts every valid embed independently |
| Simple `[su_spoiler]` wrapping a single iframe | Supported | Unwrapped cleanly; spoiler title becomes `<summary>` |
| HTML tables, headings, and external links | Preserved | Kept intact without structural changes |
| Complex `[su_spoiler]` or `[embeddoc]` shortcodes | Manual Review | Flagged in the output report for manual inspection |
| `drive.google.com/open?id=<ID>` or `/uc?id=<ID>` | Not Supported | Skipped safely and logged as `SKIP` |
| Google Docs / Sheets / Slides native embeds | Not Supported | Skipped safely and preserved as-is |
| OneDrive / Dropbox iframes | Not Supported | Skipped safely and preserved as-is |

---

## Safety & Validation Guarantees

- **Strict Domain & Scheme Validation:** Only `https://drive.google.com/file/d/...` URLs are converted; all other domains and schemes are untouched.
- **Tabnabbing Protection:** Generated fallback links include `target="_blank" rel="noopener noreferrer"`.
- **Zero In-Place Overwrites:** Source files are never modified; every non-dry-run execution writes to a unique microsecond-precision folder under `wordpress_html_output/`.
- **Idempotency Assertions:** Automated post-conversion checks verify that running the converter again on `converted.html` produces zero unintended mutations.

---

## Roadmap

- [x] **V1:** Local single-file HTML conversion (`.ipynb` & `argparse` `.py` CLI) with backups and validation
- [ ] **V2:** Batch conversion across multiple `.html` / `.htm` files in a directory
- [ ] **V3:** Fetch WordPress pages/posts directly via WordPress REST API
- [ ] **V4:** Site-wide audit report of all posts containing Google Drive embeds
- [ ] **V5:** Side-by-side HTML diff preview before applying changes
- [ ] **V6:** Push converted HTML back to WordPress via REST API
- [ ] **V7:** Automated snapshot backup and one-click rollback

---

## Contributing

Contributions, bug reports, and feature requests are welcome! Feel free to open an issue or submit a pull request for any item on the roadmap.

## License

This project is licensed under the [MIT License](LICENSE).