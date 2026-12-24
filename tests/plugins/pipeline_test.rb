# frozen_string_literal: true
require_relative '../test_helper'
require 'fileutils'
require 'nokogiri'

# Builds a real site, so disabled or misordered hooks fail here even when module tests pass.
class PipelineTest < Minitest::Test
  LAYOUT = <<~HTML
    <html><head><meta name="description" content="{{ page.description }}"></head>
    <body><div id="toc-widget" hidden><ul id="toc-list"></ul></div><div class="post-content">{{ content }}</div></body></html>
  HTML

  FEED = <<~XML
    ---
    layout: null
    permalink: /feed.xml
    ---
    <feed>{% for post in site.posts %}<content><![CDATA[{{ post.content }}]]></content>{% endfor %}</feed>
  XML

  POST = <<~'MD'
    ---
    layout: post
    title: Source
    description: 'See [[target]]'
    ---
    ## A & B

    Jekyll {% if true %}liquid{% endif %}, inline `$$` and `[[target]]`.

    Obsidian: [[target|Alias]], [[#A & B]], ![[target]], [[missing]], [[ ]].

    > [!TIP]
    > Callout with [[target]].

    - [ ] GFM task

    | a | b |
    |---|---|
    | 1 | 2 |

    Indicator evil[.]com and [out](https://example.org).

    ![alt](/a.png)

    ```javascript
    const x = [[1]];
    ```
  MD

  TARGET = "---\nlayout: post\ntitle: Target\n---\nPlain.\n"

  def self.site
    @site ||= build
  end

  def self.build
    source = Dir.mktmpdir
    Minitest.after_run { FileUtils.remove_entry(source) }
    files = { '_layouts/post.html' => LAYOUT, 'feed.xml' => FEED, '_data/topics.yml' => '',
              '_posts/2020-01-01-source.md' => POST, '_posts/2020-01-02-target.md' => TARGET }
    files.each do |name, body|
      path = File.join(source, name)
      FileUtils.mkdir_p(File.dirname(path))
      File.write(path, body)
    end
    config = Jekyll.configuration('source' => source, 'destination' => File.join(source, '_site'),
                                  'plugins_dir' => PLUGINS_DIR, 'url' => 'https://me.test', 'quiet' => true,
                                  'permalink' => '/:title', 'markdown' => 'kramdown',
                                  'kramdown' => { 'input' => 'GFM' })
    Jekyll::Site.new(config).tap(&:process)
  end

  def output(name) = File.read(File.join(self.class.site.dest, name), encoding: 'utf-8')
  def page = Nokogiri::HTML(output('source.html'))
  def body = page.at_css('.post-content')

  def test_resolves_obsidian_wikilinks
    assert_equal '/target', body.at_css('a:contains("Alias")')['href']
    assert_equal 'missing', body.at_css('.wikilink-broken').text
    assert_includes body.text, '![[target]]'
    assert_includes body.text, '[[ ]]'
  end

  def test_heading_wikilink_matches_heading_id
    assert_equal "##{body.at_css('h2')['id']}", body.at_css('p a:contains("A & B")')['href']
  end

  def test_keeps_code_and_attributes_literal
    assert_includes body.css('code').map(&:text), '[[target]]'
    assert_includes body.at_css('pre').text, '[[1]]'
    assert_equal 'See [[target]]', page.at_css('meta[name="description"]')['content']
  end

  def test_runs_every_content_hook
    %w[.callout--tip .heading-anchor .code-block__copy .defanged .task-list-item table .toc-link].each do |css|
      assert page.at_css(css), "missing #{css}"
    end
    assert_equal 'JS', body.at_css('.code-block__lang').text
    assert_equal 'lazy', body.at_css('img')['loading']
    assert_equal '_blank', body.at_css('a[href="https://example.org"]')['target']
    assert_includes body.text, 'liquid'
  end

  def test_ignores_code_when_flagging_math
    post = self.class.site.posts.docs.find { |doc| doc.data['title'] == 'Source' }
    assert_equal false, post.data['math']
  end

  def test_records_backlinks
    target = self.class.site.posts.docs.find { |doc| doc.data['title'] == 'Target' }
    assert_equal ['Source'], target.data['backlinks'].map { |doc| doc.data['title'] }
  end

  def test_resolves_wikilinks_in_feed
    assert_includes output('feed.xml'), '<a href="/target">Alias</a>'
  end
end
