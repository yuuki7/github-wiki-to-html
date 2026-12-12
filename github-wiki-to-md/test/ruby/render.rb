#!/usr/bin/env ruby
# frozen_string_literal: true

# Gollum compatibility oracle, for development only.
# Renders each page named in the converted JSON twice: via gollum-lib
# from the wiki, and via the same Markdown engine from the converter's
# Markdown. Usage: render.rb <wiki path> <converted JSON>

require 'gollum-lib'
require 'commonmarker'
require 'github/markup'
require 'json'

# github-markup's commonmarker entry targets the 1.x API; this project
# has 2.x. Replace the whole table so no other renderer can be selected
# by fallback.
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
    'converted' => GitHub::Markup.render('page.md', converted[name])
  }
end

puts JSON.generate(result)
