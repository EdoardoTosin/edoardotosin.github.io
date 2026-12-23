# toc_builder.rb - Injects build-time TOC <li> items into #toc-list and #toc-list-inline.
require 'nokogiri'
require 'cgi'

module TocBuilder
  def self.process(html)
    parsed    = Nokogiri::HTML(html)
    items     = build_items(parsed.at_css('.post-content'))
    changed   = false
    has_items = false

    %w[toc-list toc-list-inline].each do |list_id|
      list = parsed.at_css("##{list_id}")
      next unless list
      if !items.empty? && (list.children.empty? || list.text.strip.empty?)
        list.inner_html = items
        changed = true
      end
      has_items = true if list.at_css('li')
    end

    %w[toc-widget toc-widget-inline].each do |widget_id|
      widget = parsed.at_css("##{widget_id}")
      next unless widget
      has_items ? widget.remove_attribute('hidden') : widget.remove
      changed = true
    end

    changed ? parsed.to_html : html
  end

  def self.build_items(content_el)
    return '' unless content_el

    content_el.css('h2[id], h3[id], h4[id]').map do |h|
      id = h['id'].to_s.strip
      next if id.empty?
      level = h.name[1].to_i
      text  = h.children.filter_map { |n| n.text if n.text? }.join(' ').gsub(/\s+/, ' ').strip
      text  = h.text.gsub(/\s+/, ' ').strip if text.empty?
      next if text.empty?
      %(<li class="toc-item toc-item--h#{level}"><a class="toc-link" href="##{id}">#{CGI.escapeHTML(text)}</a></li>)
    end.compact.join("\n")
  end
end

Jekyll::Hooks.register [:documents], :post_render do |doc|
  next unless doc.output_ext == '.html'
  next unless doc.data['layout'] == 'post'
  next unless doc.output.is_a?(String)

  doc.output = TocBuilder.process(doc.output)
end
