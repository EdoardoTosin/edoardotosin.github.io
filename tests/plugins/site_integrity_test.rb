# frozen_string_literal: true
require_relative '../test_helper'
require_plugin 'site_integrity'

class SiteIntegrityTest < Minitest::Test
  def checksum(files)
    Dir.mktmpdir do |dir|
      files.each { |name, body| File.write(File.join(dir, name), body) }
      SiteIntegrity.calculate(dir)
    end
  end

  def test_is_independent_of_write_order
    assert_equal checksum('a' => '1', 'b' => '2'), checksum('b' => '2', 'a' => '1')
  end

  def test_changes_with_content
    refute_equal checksum('a' => '1')[:checksum], checksum('a' => '2')[:checksum]
  end

  def test_changes_with_file_name
    refute_equal checksum('a' => '1')[:checksum], checksum('b' => '1')[:checksum]
  end

  def test_skips_build_stamped_files
    assert_equal checksum('a' => '1'), checksum('a' => '1', 'sw.js' => 'x', 'feed.xml' => 'y')
  end
end
