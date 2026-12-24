# frozen_string_literal: true

module MarkdownCode
  FENCE_RE  = /^[ \t>]*(`{3,}|~{3,})[ \t]*([^\n`]*)\n.*?^[ \t>]*\1[`~]*[ \t]*$/m.freeze
  INLINE_RE = /(?<!`)(`+)(?!`)(?:(?!\n[ \t]*\n).)+?(?<!`)\1(?!`)/m.freeze

  def self.strip(text)
    text.to_s.gsub(FENCE_RE, '').gsub(INLINE_RE, '')
  end

  def self.languages(text)
    text.to_s.scan(FENCE_RE).map { |_fence, info| info.split.first }
  end
end
