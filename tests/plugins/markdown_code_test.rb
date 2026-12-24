# frozen_string_literal: true
require_relative '../test_helper'
require_plugin 'markdown_code'

class MarkdownCodeTest < Minitest::Test
  def strip(text) = MarkdownCode.strip(text)

  def test_strips_inline_spans = assert_equal('a  b', strip('a `$$` b'))
  def test_strips_double_backtick_spans = assert_equal('a  b', strip('a `` x ` y `` b'))
  def test_strips_tilde_fences = assert_equal('', strip("~~~sh\n$$\n~~~"))
  def test_strips_nested_fences = assert_equal('', strip("````md\n```mermaid\n```\n````"))
  def test_strips_quoted_fences = assert_equal('', strip("> ```\n> $$\n> ```"))
  def test_keeps_prose_after_lone_backtick = assert_equal("`\n\n$$", strip("`\n\n$$"))
  def test_lists_top_level_languages = assert_equal(['md'], MarkdownCode.languages("````md\n```mermaid\n```\n````"))
  def test_lists_quoted_fence_language = assert_equal(['mermaid'], MarkdownCode.languages("> ```mermaid\n> x\n> ```"))
end
