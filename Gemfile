# frozen_string_literal: true

# The Ruby side is the converter's differential oracle (compat/); the
# site's build and the TypeScript converter do not use these gems.
# Every entry is read by the oracle's code, its checks, or its tests.

source 'https://rubygems.org'

ruby '~> 4.0'

# Required by the oracle's converter code.
gem 'commonmarker', '~> 2.10.1'
gem 'nokogiri', '~> 1.19'
gem 'rugged', '~> 1.9'
gem 'whatlanguage', '~> 3.0'
# gollum-lib requires base64 when it loads, without declaring it.
gem 'base64', '~> 0.3.0'

group :development do
  # The real Gollum implementation, for the compatibility harness the
  # oracle is meant to become (see compat/README.md and TODO.md). No
  # current test loads it; its hand-written signature stays in
  # compat/sig.
  gem 'gollum-lib', '~> 6.1'
  gem 'rake', '~> 13.4.2'
  gem 'rbs', '~> 4.2.0'
  gem 'rbs-inline', '~> 0.14.0'
  gem 'rspec', '~> 3.13'
  gem 'rubocop', '~> 1.92.1'
  gem 'rubocop-rake', '~> 0.7.1'
  gem 'rubocop-rbs_inline', '~> 2.0.0'
  gem 'rubocop-rspec', '~> 3.10'
  gem 'steep', '~> 2.1.0'
  # YARD's documentation server (bundle exec rake docs:server).
  gem 'webrick', '~> 1.9.2'
  gem 'yard', '~> 0.9.45'
end
