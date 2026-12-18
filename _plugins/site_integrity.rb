# frozen_string_literal: true

require 'digest'
require 'find'

module SiteIntegrity
  EXCLUDED_FILES = %w[feed.xml sw.js].freeze

  # Returns a deterministic SHA-256 checksum of the generated site.
  def self.calculate(destination)
    digest = Digest::SHA256.new
    files = []

    Find.find(destination) do |path|
      next unless File.file?(path)

      relative_path = path.delete_prefix("#{destination}/")
      next if EXCLUDED_FILES.include?(relative_path)

      files << [relative_path, path]
    end

    files.sort_by! { |relative_path, _| relative_path.b }

    files.each do |relative_path, path|
      digest.update(relative_path)
      digest.update("\0")

      File.open(path, 'rb') do |file|
        while (chunk = file.read(64 * 1024))
          digest.update(chunk)
        end
      end

      digest.update("\0")
    end

    {
      checksum: digest.hexdigest,
      file_count: files.length
    }
  end

  # Prints the site integrity report.
  def self.print_report(destination)
    result = calculate(destination)

    Jekyll.logger.info(
      'Site integrity:',
      "SHA256 #{result[:checksum]}"
    )

    Jekyll.logger.info(
      'Site integrity:',
      "#{result[:file_count]} files verified (excluding #{EXCLUDED_FILES.join(', ')})"
    )
  end
end

Jekyll::Hooks.register :site, :post_write do |site|
  SiteIntegrity.print_report(site.dest)
end
