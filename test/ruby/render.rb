#!/usr/bin/env ruby
# frozen_string_literal: true

# The Gollum compatibility oracle, for development only.
#
# Renders every Markdown page of a wiki with the real gollum-lib, and
# renders the converter's Markdown for the same page with the same
# Markdown engine gollum uses, so the two can be compared after parsing
# (the comparison itself is the TypeScript side's, in
# test/compat/gollum.test.ts).
#
#   bundle exec ruby compat/oracle/render.rb <wiki path> <converted JSON>
#
# The converted JSON maps a page's slug to its converted Markdown body;
# pages absent from it are not rendered.

require 'gollum-lib'
require 'commonmarker'
require 'github/markup'
require 'json'

# gollum-lib renders Markdown through github-markup, whose commonmarker
# entry targets the 1.x API; this project has commonmarker 2.x (see
# AGENTS.md), so the whole table is replaced.
GitHub::Markup::Markdown::MARKDOWN_GEMS.replace(
  'commonmarker' => proc do |content, options: {}|
    Commonmarker.to_html(
      content,
      options: {
        render: { unsafe: true, hardbreaks: false, gfm_quirks: true, escaped_char_spans: false },
        extension: {
          math_dollars: true, math_code: true, strikethrough: true, tagfilter: true,
          table: true, autolink: true, tasklist: true, footnotes: true
        }
      },
      plugins: { syntax_highlighter: nil }
    )
  end
)

wiki_path, converted_path = ARGV
unless wiki_path && converted_path
  warn 'usage: render.rb <wiki path> <converted JSON>'
  exit 2
end

converted = JSON.parse(File.read(converted_path))
wiki = Gollum::Wiki.new(wiki_path)

result = {}
wiki.pages.each do |page|
  next unless page.format == :markdown

  name = page.filename_stripped
  next unless converted.key?(name)

  result[name] = {
    'gollum' => page.formatted_data,
    # The same Markdown engine, on the converter's Markdown: the
    # comparison is of what each means, not of how each spells it.
    'converted' => GitHub::Markup.render('page.md', converted[name])
  }
end

puts JSON.generate(result)
