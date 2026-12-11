# frozen_string_literal: true

# Ruby is kept for one thing only: the Gollum compatibility oracle (`pnpm exec nx test-ruby`), which
# renders the wiki with the real gollum-lib and the converter's Markdown through the same engine
# gollum uses. Nothing in the site's build or the converter uses these gems.

source 'https://rubygems.org'

ruby '~> 4.0'

gem 'gollum-lib', '~> 6.1'
gem 'commonmarker', '~> 2.10.1'
# The three gems below are required by gollum-lib and github-markup at load time, without being
# declared by them: Ruby 4 no longer ships them as default gems.
gem 'ostruct', '~> 0.6'
gem 'rdoc', '~> 6.14'
gem 'base64', '~> 0.3.0'
