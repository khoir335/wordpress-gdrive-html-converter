"""Convert WordPress Google Drive iframes to click-to-load HTML."""
import argparse
from datetime import datetime
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit, parse_qs, urlencode

try:
    from bs4 import BeautifulSoup
except ImportError:
    raise SystemExit("Missing dependency. Run: py -m pip install beautifulsoup4")


def parse_drive_url(url):
    try:
        parsed = urlsplit(url)
    except ValueError:
        return None
    if parsed.scheme != 'https' or parsed.netloc.lower() != 'drive.google.com':
        return None
    match = re.fullmatch(r'/file/d/([A-Za-z0-9_-]+)/(?:preview|view)/?', parsed.path)
    if not match:
        return None
    query = parse_qs(parsed.query)
    return match.group(1), query.get('resourcekey', [''])[0]


def convert_html(source):
    soup = BeautifulSoup(source, 'html.parser')
    report = []
    for frame in list(soup.find_all('iframe')):
        parsed = parse_drive_url(frame.get('src', ''))
        if not parsed:
            report.append(('SKIP', frame.get('src', ''), 'Unsupported iframe URL'))
            continue
        if frame.find_parent('details'):
            report.append(('SKIP', frame.get('src', ''), 'Already inside details; review manually'))
            continue
        file_id, resource_key = parsed
        title = frame.get('title') or 'Pratinjau PDF'
        # Remove only a directly surrounding, otherwise empty spoiler.
        before, after = frame.previous_sibling, frame.next_sibling
        spoiler = re.fullmatch(r'\s*\[su_spoiler(?:\s+[^\]]*)?\]\s*', str(before or ''))
        end = re.fullmatch(r'\s*\[/su_spoiler\]\s*', str(after or ''))
        if spoiler and end:
            before.extract()
            after.extract()
        details = soup.new_tag('details', attrs={'class': 'gdrive-preview', 'data-file-id': file_id, 'data-document-title': title})
        if resource_key:
            details['data-resource-key'] = resource_key
        summary = soup.new_tag('summary')
        summary.string = 'Tampilkan/Sembunyikan Berkas'
        details.append(summary)
        content = soup.new_tag('div', attrs={'class': 'gdrive-preview-content'})
        content.append(soup.new_tag('div', attrs={'class': 'gdrive-frame-container'}))
        href = f'https://drive.google.com/file/d/{file_id}/view'
        if resource_key:
            href += '?' + urlencode({'resourcekey': resource_key})
        link = soup.new_tag('a', href=href, target='_blank', rel='noopener noreferrer')
        link.string = 'Buka di Google Drive'
        content.append(link)
        details.append(content)
        frame.replace_with(details)
        report.append(('CONVERTED', file_id, title))
    output = str(soup)
    return output, report



def validate_html(output):
    result = BeautifulSoup(output, 'html.parser')
    for preview in result.select('details.gdrive-preview'):
        if not preview.get('data-file-id'):
            raise ValueError('Preview is missing data-file-id.')
        if preview.select_one('.gdrive-frame-container') is None:
            raise ValueError('Preview is missing its frame container.')
        if preview.find('iframe'):
            raise ValueError('Preview contains an unexpected iframe.')
    if convert_html(output)[0] != output:
        raise ValueError('Idempotency validation failed.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input_file', type=Path, help='Input UTF-8 HTML file')
    parser.add_argument('-o', '--output-dir', type=Path,
                        default=Path('wordpress_html_output'),
                        help='Output root directory (default: wordpress_html_output)')
    parser.add_argument('--dry-run', action='store_true',
                        help='Convert and validate without writing files')
    args = parser.parse_args()
    try:
        if args.input_file.suffix.lower() not in ('.html', '.htm'):
            raise ValueError('Input must be an .html or .htm file.')
        original = args.input_file.read_bytes()
        source = original.decode('utf-8-sig')
        output, report = convert_html(source)
        validate_html(output)
        for row in report:
            print(*row, sep=' | ')
        print('Converted:', sum(row[0] == 'CONVERTED' for row in report))
        print('Skipped:', sum(row[0] == 'SKIP' for row in report))
        if '[embeddoc' in output or '[su_spoiler' in output:
            print('REVIEW: Remaining shortcodes require manual inspection.')
        print('Validation passed. Review table structure manually.')
        if args.dry_run:
            print('Dry run: no files written.')
            return 0
        folder = args.output_dir / datetime.now().strftime('%Y%m%d_%H%M%S_%f')
        folder.mkdir(parents=True, exist_ok=False)
        (folder / 'original.html').write_bytes(original)
        (folder / 'converted.html').write_bytes(output.encode('utf-8'))
        print('Backup:', (folder / 'original.html').resolve())
        print('Output:', (folder / 'converted.html').resolve())
        return 0
    except (OSError, ValueError) as exc:
        print(f'ERROR: {exc}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())
