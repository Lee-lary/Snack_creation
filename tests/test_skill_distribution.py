import re
import subprocess
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SKILLS_ROOT = ROOT / "skills"
EXPECTED = {
    "playwrightcli-ecommerce-crawler",
    "playwrightcli-jingdong-save-comments",
    "playwrightcli-taobao-save-comments",
}
BANNED_TEXT = (
    "D:\\Snack_Creation",
    "C:\\Users\\Lee",
    "D:\\Eng_practice",
    "oreo_core",
    "mondelez_adjacent",
)
BANNED_OUTPUT_FIELDS = (
    "nickname",
    "image_urls",
    "pic_urls",
    "raw_text",
    "avatar",
    "user_id",
)


class SkillDistributionTests(unittest.TestCase):
    def test_expected_skills_exist_with_valid_frontmatter(self):
        self.assertEqual({path.name for path in SKILLS_ROOT.iterdir() if path.is_dir()}, EXPECTED)
        for skill_name in EXPECTED:
            content = (SKILLS_ROOT / skill_name / "SKILL.md").read_text(encoding="utf-8")
            match = re.match(r"^---\n(.*?)\n---\n", content, flags=re.DOTALL)
            self.assertIsNotNone(match, skill_name)
            frontmatter = match.group(1)
            self.assertIn(f"name: {skill_name}", frontmatter)
            self.assertRegex(frontmatter, r"(?m)^description: .+")

    def test_no_project_paths_or_project_specific_sample_labels(self):
        for path in SKILLS_ROOT.rglob("*"):
            if not path.is_file():
                continue
            text = path.read_text(encoding="utf-8")
            for banned in BANNED_TEXT:
                self.assertNotIn(banned, text, f"{banned} in {path}")

    def test_scrapers_do_not_define_identity_media_or_raw_payload_fields(self):
        for path in SKILLS_ROOT.rglob("*.cjs"):
            text = path.read_text(encoding="utf-8")
            for field in BANNED_OUTPUT_FIELDS:
                self.assertNotRegex(text, rf"(?i)\b{re.escape(field)}\b", f"{field} in {path}")

    def test_openai_yaml_uses_interface_and_skill_trigger(self):
        for skill_name in EXPECTED:
            path = SKILLS_ROOT / skill_name / "agents" / "openai.yaml"
            content = path.read_text(encoding="utf-8")
            self.assertTrue(content.startswith("interface:\n"), skill_name)
            self.assertIn(f"${skill_name}", content)

    def test_skills_have_no_scaffold_placeholders_or_missing_tool_paths(self):
        for path in SKILLS_ROOT.rglob("*.md"):
            text = path.read_text(encoding="utf-8")
            self.assertNotIn("TODO:", text, str(path))
            self.assertNotIn(".\\tools\\ecommerce\\", text, str(path))
            self.assertNotIn(".\\.codex\\skills\\", text, str(path))

    def test_scraper_help_does_not_require_browser_or_login_state(self):
        scripts = (
            SKILLS_ROOT / "playwrightcli-jingdong-save-comments" / "scripts" / "scrape-jingdong-comments.cjs",
            SKILLS_ROOT / "playwrightcli-taobao-save-comments" / "scripts" / "scrape-taobao-comments.cjs",
        )
        for script in scripts:
            result = subprocess.run(
                ["node", str(script), "--help"],
                capture_output=True,
                text=True,
                timeout=10,
                check=False,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("Usage:", result.stdout)


if __name__ == "__main__":
    unittest.main()
